//! One native attempt for an authorized pane. The isolated-view bridge must supply the proof of
//! peer identity. Until that bridge exists there is no production issuer for `VerifiedPeer`.

use std::collections::{hash_map::Entry, HashMap};
use std::future::Future;
use std::sync::{Arc, Mutex, Weak};

use rustls::pki_types::ServerName;
use tokio::sync::watch;
use uuid::Uuid;

use super::{gateway, PageReceipt, Proxies, ProxyTable, SshPage, Upstream};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Revocation {
    Stopped,
    Replaced,
    /// The owning page retired or the managed proxy state was dropped.
    PageRetired,
}

#[derive(Debug, PartialEq, Eq)]
enum Error {
    PageRetired,
    OpaqueOrigin,
    WrongPeer,
    Revoked(Revocation),
    Transport,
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
    ) -> Result<Self, Error> {
        let origin = isolated_url.origin();
        if !origin.is_tuple() {
            return Err(Error::OpaqueOrigin);
        }
        let pane = Pane {
            owner: page.owner,
            id: pane,
        };
        let mut table = proxies.table.lock().unwrap();
        table
            .ensure_generation(&pane.owner, page.generation)
            .map_err(|_| Error::PageRetired)?;
        let (sender, generation) = watch::channel(None);
        if let Some(replaced) = table.free_rdp.0.insert(pane.clone(), sender) {
            replaced.send_replace(Some(Revocation::Replaced));
        }
        Ok(Self {
            registration: Registration(Stop {
                table: Arc::downgrade(&proxies.table),
                pane,
                generation,
            }),
            origin: origin.ascii_serialization(),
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
