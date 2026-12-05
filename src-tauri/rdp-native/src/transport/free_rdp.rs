//! Native attempt ownership for an isolated pane and its separate transport.

use std::collections::{hash_map::Entry, HashMap};
use std::future::Future;
use std::sync::{Arc, Mutex, Weak};

use rustls::pki_types::ServerName;
use tokio::sync::watch;
use uuid::Uuid;

use super::{gateway, PageReceipt, Proxies, ProxyTable, SshPage, Upstream};

mod peer_trust;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Revocation {
    Stopped,
    Replaced,
    /// The owning page retired or the managed proxy state was dropped.
    PageRetired,
}

#[derive(Debug, PartialEq, Eq)]
enum Error {
    WrongPeer,
    Revoked(Revocation),
    Transport,
    HandshakeTimedOut,
    WithoutNla,
    Tls(String),
    MissingPeerKey,
    CertificateRefused(String),
    PolicyClosed,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FreeRdpViewRefusal {
    PageRetired,
    OpaqueOrigin,
    Stopped,
    Replaced,
    AlreadyBound,
    StaleAttempt,
    WrongChild,
    WrongOrigin,
    AlreadyReady,
}

/// A workspace page captured by the trusted Rust host before it schedules child creation.
pub struct FreeRdpPageReceipt<'a> {
    proxies: &'a Proxies,
    owner: String,
    generation: u64,
}

impl Proxies {
    /// Capture the issuing workspace at trusted receipt.
    pub fn capture_free_rdp_page(&self, owner: &str) -> FreeRdpPageReceipt<'_> {
        FreeRdpPageReceipt {
            proxies: self,
            owner: owner.into(),
            generation: self.generation(owner),
        }
    }
}

impl FreeRdpPageReceipt<'_> {
    /// Reserve this pane before asynchronous creation of its isolated child.
    pub fn register(
        self,
        pane: Uuid,
        isolated_url: &tauri::Url,
    ) -> Result<FreeRdpViewLease, FreeRdpViewRefusal> {
        let (registration, origin) = Registration::begin(
            self.proxies,
            self.owner,
            self.generation,
            pane,
            isolated_url,
        )?;
        Ok(FreeRdpViewLease {
            registration,
            origin,
            attachment: Attachment::Unbound,
        })
    }
}

/// Identity minted by the trusted host for an observed live native child instance.
#[derive(Clone)]
pub struct FreeRdpNativeChild(Arc<()>);

impl FreeRdpNativeChild {
    /// Mint once per native child. Re-observation must recover the token from the native
    /// instance, using its platform identity and lifetime.
    pub fn mint() -> Self {
        Self(Arc::new(()))
    }
}

/// The binding captured with the child's callback for this particular attempt.
pub struct FreeRdpChildBinding {
    generation: Generation,
    child: FreeRdpNativeChild,
}

enum Attachment {
    Unbound,
    Bound,
    Ready,
}

/// Owns the pane registration. Dropping the lease stops that exact attempt.
pub struct FreeRdpViewLease {
    registration: Registration,
    origin: String,
    attachment: Attachment,
}

impl FreeRdpViewLease {
    /// Bind the child returned by native creation to the reserved attempt.
    pub fn bind_child(
        &mut self,
        child: FreeRdpNativeChild,
    ) -> Result<FreeRdpChildBinding, FreeRdpViewRefusal> {
        self.registration.while_live(|generation| {
            if !matches!(self.attachment, Attachment::Unbound) {
                return Err(FreeRdpViewRefusal::AlreadyBound);
            }
            self.attachment = Attachment::Bound;
            Ok(FreeRdpChildBinding {
                generation: generation.clone(),
                child,
            })
        })
    }

    /// Record child readiness using the original binding and the host's live native observation.
    /// Readiness applies to the view only. Transport admission has its own peer verification.
    pub fn ready(
        &mut self,
        binding: &FreeRdpChildBinding,
        sender: &FreeRdpNativeChild,
        observed_url: &tauri::Url,
    ) -> Result<(), FreeRdpViewRefusal> {
        let origin = observed_url.origin().ascii_serialization();
        self.registration.while_live(|generation| {
            if !generation.same_channel(&binding.generation) {
                return Err(FreeRdpViewRefusal::StaleAttempt);
            }
            if !Arc::ptr_eq(&binding.child.0, &sender.0) {
                return Err(FreeRdpViewRefusal::WrongChild);
            }
            if origin != self.origin {
                return Err(FreeRdpViewRefusal::WrongOrigin);
            }
            if matches!(self.attachment, Attachment::Ready) {
                return Err(FreeRdpViewRefusal::AlreadyReady);
            }
            self.attachment = Attachment::Ready;
            Ok(())
        })
    }

    /// Stop the registered attempt. The host disposes its child and asset listener.
    pub fn stop(&self) {
        self.registration.0.stop();
    }
}

/// The immutable authorization from the trusted workspace. Gateway address, account, and
/// destination stay in Upstream alongside its resolved via. The owner handles gateway consent
/// before sign-in and must be scoped to the same attempt.
struct AuthorizedRoute {
    upstream: Upstream,
    server_name: ServerName<'static>,
    gateway_owner: Arc<dyn gateway::Hooks>,
}

struct Route {
    authorized: AuthorizedRoute,
    ssh: Arc<dyn SshPage>,
}

#[derive(Clone, PartialEq, Eq, Hash)]
struct Pane {
    owner: String,
    id: Uuid,
}

type Generation = watch::Receiver<Option<Revocation>>;

fn while_live<T>(generation: &Generation, apply: impl FnOnce() -> T) -> Result<T, Revocation> {
    // Keep the read guard through the transition so revocation and handoff have a defined order.
    let revoked = generation.borrow();
    match *revoked {
        Some(reason) => Err(reason),
        None if generation.has_changed().is_err() => Err(Revocation::PageRetired),
        None => Ok(apply()),
    }
}

#[derive(Default)]
pub(super) struct Attempts(HashMap<Pane, watch::Sender<Option<Revocation>>>);

impl Attempts {
    pub(super) fn retire(&mut self, owner: &str) {
        self.0.retain(|pane, revocation| {
            if pane.owner == owner {
                revocation.send_replace(Some(Revocation::PageRetired));
                false
            } else {
                true
            }
        });
    }

    pub(super) fn retire_all(&mut self) {
        for (_, revocation) in self.0.drain() {
            revocation.send_replace(Some(Revocation::PageRetired));
        }
    }
}

/// Provided by a native bridge that attests the isolated instance. A header or a renderer
/// message cannot construct this proof. Channel identity is unique across pane and page reuse.
struct VerifiedPeer {
    origin: String,
    generation: Generation,
}

#[derive(Clone)]
struct Stop {
    table: Weak<Mutex<ProxyTable>>,
    pane: Pane,
    generation: Generation,
}

impl Stop {
    fn stop(&self) {
        let Some(table) = self.table.upgrade() else {
            return;
        };
        let mut table = table.lock().unwrap();
        let attempts = &mut table.free_rdp.0;
        match attempts.entry(self.pane.clone()) {
            Entry::Occupied(entry) if self.generation.same_channel(&entry.get().subscribe()) => {
                entry.remove().send_replace(Some(Revocation::Stopped));
            }
            _ => {}
        }
    }
}

struct Attempt {
    registration: Registration,
    origin: String,
    route: Route,
}

struct Registration(Stop);

impl Registration {
    fn begin(
        proxies: &Proxies,
        owner: String,
        page_generation: u64,
        pane: Uuid,
        isolated_url: &tauri::Url,
    ) -> Result<(Self, String), FreeRdpViewRefusal> {
        let origin = isolated_url.origin();
        if !origin.is_tuple() {
            return Err(FreeRdpViewRefusal::OpaqueOrigin);
        }
        let pane = Pane { owner, id: pane };
        let mut table = proxies.table.lock().unwrap();
        table
            .ensure_generation(&pane.owner, page_generation)
            .map_err(|_| FreeRdpViewRefusal::PageRetired)?;
        let (sender, generation) = watch::channel(None);
        if let Some(replaced) = table.free_rdp.0.insert(pane.clone(), sender) {
            replaced.send_replace(Some(Revocation::Replaced));
        }
        let registration = Self(Stop {
            table: Arc::downgrade(&proxies.table),
            pane,
            generation,
        });
        Ok((registration, origin.ascii_serialization()))
    }

    fn while_live<T>(
        &self,
        apply: impl FnOnce(&Generation) -> Result<T, FreeRdpViewRefusal>,
    ) -> Result<T, FreeRdpViewRefusal> {
        let generation = &self.0.generation;
        while_live(generation, || apply(generation)).map_err(|reason| match reason {
            Revocation::Stopped => FreeRdpViewRefusal::Stopped,
            Revocation::Replaced => FreeRdpViewRefusal::Replaced,
            Revocation::PageRetired => FreeRdpViewRefusal::PageRetired,
        })?
    }
}

impl Drop for Registration {
    fn drop(&mut self) {
        self.0.stop();
    }
}

impl Attempt {
    /// Register at receipt, before any asynchronous work or delivery to the isolated view.
    fn begin(
        proxies: &Proxies,
        page: PageReceipt,
        pane: Uuid,
        authorized: AuthorizedRoute,
        isolated_url: &tauri::Url,
    ) -> Result<Self, FreeRdpViewRefusal> {
        let (registration, origin) =
            Registration::begin(proxies, page.owner, page.generation, pane, isolated_url)?;
        Ok(Self {
            registration,
            origin,
            route: Route {
                authorized,
                ssh: page.ssh,
            },
        })
    }

    fn stop_handle(&self) -> Stop {
        self.registration.0.clone()
    }

    /// Consume the attempt. The native driver must own the attach and relay in this future so
    /// dropping it closes the transport. Only its terminal result can cross this boundary.
    async fn run<F>(self, peer: VerifiedPeer, drive: impl FnOnce(Route) -> F) -> Result<(), Error>
    where
        F: Future<Output = Result<(), Error>>,
    {
        let Self {
            registration,
            origin,
            route,
        } = self;
        let mut revoked = registration.0.generation.clone();
        if !revoked.same_channel(&peer.generation) || origin != peer.origin {
            return Err(Error::WrongPeer);
        }
        tokio::select! {
            biased;
            _ = revoked.changed() => {
                Err(Error::Revoked(revoked.borrow().unwrap_or(Revocation::PageRetired)))
            }
            result = async { drive(route).await } => {
                match *revoked.borrow() {
                    Some(reason) => Err(Error::Revoked(reason)),
                    None if revoked.has_changed().is_err() => {
                        Err(Error::Revoked(Revocation::PageRetired))
                    }
                    None => result,
                }
            }
        }
    }
}

#[cfg(test)]
mod session_tests;
