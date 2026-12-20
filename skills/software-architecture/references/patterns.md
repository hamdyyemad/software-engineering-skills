# Patterns: when, when not, cost, minimal shape

Distilled from the author's software architecture course notes, plus standard practice where the course is silent. Use a pattern only when the decision guide's forces call for it. Every card ends with the cheapest version that still works.

## Contents
1. Layered (n-tier): open/closed layers, sinkhole
2. Dependency inversion and the composition root (DIP vs DI)
3. Ports and adapters (hexagonal): input vs output ports
4. Onion / Clean: one class per use case, request mapping, framework leaks
5. Domain modeling: rich vs anemic, services, value objects, aggregates, factories, events
6. Modular monolith and vertical slices: module criteria, facade vs gateway, enforcing boundaries
7. CQRS and eventual consistency
8. Testing strategy that matches the structure
9. Microservices and event-driven architecture
10. Presentation patterns (MVC / MVP / MVVM)

---

## 1. Layered (n-tier)
**What:** horizontal layers (presentation → business → data access), each depending on the one below. Layers are logical; *tiers* are deployment units. Three layers can ship as one tier.
**Use when:** small or CRUD-heavy apps, early stages, or a team new to structure.
**Skip or evolve when:** rich rules must be tested without the DB, vendors are volatile, or features keep cutting across every layer (move to rungs 2–5).
**Costs:** every layer is coupled to the one below; one capability is spread across all folders; it's often unclear where a rule goes.
- *Closed layers* (call only the layer directly below): isolation, but pass-through code.
- *Open layers* (may skip down): less boilerplate, but a change at the bottom breaks everything above.
- **Sinkhole:** a middle layer that only forwards. If most requests pass straight through, the layering is too fine. Let reads skip the service, and record that as a rule, not an accident.
**Minimal shape:** `route → service function → repository function`. No interfaces.

## 2. Dependency inversion and the composition root
**What:** the business side owns the interface it needs (`IUserRepository`); the data side implements it. The source-code arrow now points toward the business. A **composition root** (`main`, `composition.ts`, a DI container) is the only place that names concrete classes and wires them.
**DIP vs DI:** DIP is the principle of *which way dependencies point and who owns the abstraction*. DI is the technique of *passing dependencies in*. Injecting a concrete class is DI without DIP. Manual wiring without a container is DIP without a framework.
**Use when:** the business code must run without the DB or vendor (tests, swaps), or the outside part is volatile.
**Costs:** an interface and a wiring line per dependency.
**Common mistake:** putting the interface *next to its implementation* in infrastructure. The core then imports infrastructure again, and the inversion is gone.
**Minimal shape:** an interface in `domain/`, a class in `infrastructure/`, one `new` in the composition root.

## 3. Ports and adapters (hexagonal)
**What:** the core talks to the world only through **ports** (interfaces in the core); **adapters** plug in on either side. Driving adapters (routes, CLI, webhooks, jobs) call in; driven adapters (DB, email, payment, AI) are called out.
- **Input ports:** the outside calls in, which already points inward, so no inversion is needed. A use case's public method is enough; a separate interface is optional.
- **Output ports:** this is where inversion happens. The core declares `PaymentGateway`, and `StripePaymentGateway` implements it.
- Ports are shaped by what the core needs, not by the vendor's or ORM's API.
**Use when:** valuable, long-lived logic with outside dependencies that may change or need fakes.
**Skip when:** small CRUD or short-lived apps. The course's own verdict is that hexagonal is *not for small projects* because of the mapping overhead.
**Minimal shape:** output ports only for real outside dependencies; no input-port interfaces; DB rows mapped only where the domain type differs.

## 4. Onion / Clean
**What:** hexagonal with the core split into rings: domain model → domain services → application (use cases). Every arrow points inward. Clean Architecture's signature move is **one class per use case** (`CreateEmployeeUseCase.execute`) instead of one big service. Folders should "scream" the business (`orders/`, `refunds/`), not the framework.
**Lessons worth keeping:**
- **Check direction by reading imports and constructor parameters.** That shows the real architecture, whatever the folders say.
- **Don't let the API shape the use case.** If the request changes (fields move to headers), map a request/view model to the use case's input instead of loosening the use case.
- **Framework annotations or loggers in the core are leaks.** Tolerate them pragmatically, or put a small `Logger` port in the domain and wire registration in the composition root.
**Use when:** a rich, long-lived domain where several people add use cases.
**Costs:** the most files per feature (entity, value objects, port, use case, repository, mapper, DTO).
**Minimal shape:** use-case classes plus repositories; add entities and value objects only where invariants exist.

## 5. Domain modeling
**What belongs in the core:**
- Business concepts.
- Invariants (true whatever the entry point or database).
- Use cases (what the system does, not how it's delivered).
- Domain services (rules that span several entities).
- Ports.

**What doesn't:** routes, Server Actions, resolvers, ORMs, SQL, SDKs, React. The test: *if this code disappeared, would the business still make sense?* If so, it's an adapter.

**Rich vs anemic:**
- A *rich* model guards its own state (`order.pay()` refuses a second payment).
- An *anemic* model is getters and setters, with the rules spread across `*Service`/`*Helper` classes.
- Anemic is **fine** for CRUD data with no rules and for read models. Don't invent behavior.

**Who does what:**
| Piece | Holds | Example |
|---|---|---|
| Entity / value object | Rules about its own state | "quantity ≥ 0", "can't refund more than paid" |
| Domain service | Rules spanning several entities; entities don't call each other | Pricing across cart, customer and promotions |
| Application service / use case | Orchestration of one user goal: load, call rules, save, notify | `RefundOrderUseCase` |

Start with the use case; extract a domain service when business `if`s pile up in it. Push each rule down to the lowest piece that can own it.

**Value object:** immutable, validated on creation (`PersonEmail.from(raw)`), compared by value. It replaces validation bloat in constructors. Provide `fromDatabase` / `fromNullable` factories when loading must skip or relax checks.

**Aggregate root:** the entity through which a cluster (Order + its lines + its refunds) is changed, guarding the whole cluster's invariants.

**Factory method vs constructor:** a constructor is also used when loading from the DB, so never raise "created" events in it. `Order.place(...)` states intent and can record the event.

**Domain events vs integration events:**
- Domain events are internal facts, free to change.
- Integration events are DTOs published to other modules. They're a contract, so keep them stable.
- Map one to the other in infrastructure, and don't create events no one consumes.

**Placement heuristic:**
1. Always true regardless of delivery or storage → entity or value object.
2. Spans entities → domain service.
3. Steps of one goal → use case.
4. Talks to the outside → port plus adapter.
5. Parses or formats transport data → edge (route, controller).

## 6. Modular monolith and vertical slices
**What:** one deployment, split into modules by **business capability**. Each module holds everything its feature needs (its own layers, its own tables) and exposes one entry point.
**A good module:**
- **(a) Independent:**
  - Few dependencies.
  - Weak ones (a *chatty* pair should merge).
  - Dependencies on stable modules only.
- **(b) Complete:** adding a feature doesn't force edits across the whole codebase.
- **(c) Has a contract:** others use only its public entry (facade / `index.ts`), never its internals.

**Vertical slice:** organize by feature (`refunds/`) instead of by technical type (`controllers/`, `services/`). Slices trade cross-feature reuse for locality. Some duplication between slices is cheaper than early shared abstractions.

**Facade vs gateway:**
| | Lives in | Job |
|---|---|---|
| **Facade** | The provider module | A single entry point that hides its internals. Like a waiter: you don't go into the kitchen |
| **Gateway / port** | The consumer module | How *I* reach the other module. The interface sits in my domain or application; the implementation sits in my infrastructure or composition root, so the mechanism (direct call → event → HTTP) can change |

Map the provider's DTO to your own type at the gateway, so the other module's shape doesn't spread through yours.

**Ports between modules vs module facades:** same mechanics, different owner. A port is owned by the *consumer* (inversion); a facade is owned by the *provider* (encapsulation).

**Enforce the boundaries or they'll rot:** lint rules or dependency-cruiser in Node, project references in .NET, `ApplicationModules.verify()` (Spring Modulith) in Java.

**Use when:** several capabilities with their own data, a growing team, or wanting boundaries without distributed-system costs. It's also the best stepping stone to services. As the business grows, give modules separate DB schemas.
**Skip when:** one cohesive domain in a small app.

## 7. CQRS and eventual consistency
**What:** separate the write side (commands, rules) from the read side (queries, plain DTOs or views).
- **CQRS-lite:** the same DB, with queries skipping the domain. Almost always worth it, and nearly free.
- **Full CQRS:** separate read stores fed by events. This adds lag and a second model.

Layout used in the course:
```
shipping/
  commands/  (application, domain, infrastructure)
  queries/   (application, infrastructure)   # no domain
```
**Rule:** a module may keep an eventually consistent copy of another module's data for display. For **critical decisions, especially money, ask the source module** at the moment of the decision.

## 8. Testing strategy that matches the structure
**Judge a strategy on three things:**
- Certainty: do you still test by hand?
- Speed.
- Maintainability: does a refactor break tests?

**Approaches:**
- **Mockist (London):** fake every collaborator. Fastest, but coupled to implementation, so refactors break the tests.
- **Classical (Chicago):** fake only what you don't control (outside APIs, email).
  - Seeding the DB directly is coupled to the schema.
  - **Setting up data through the module's own API** gives the highest certainty and maintainability.
- **Mix them:** behavior tests through the module API for most logic; mocks for awkward outside systems; a few end-to-end tests; manual testing where the return on investment is low.
- **Legacy code:** pin current behavior with characterization or snapshot tests, *then* refactor.
- **Coverage** says what ran, not whether the assertions are right. Mutation testing checks the tests themselves.

**Structure follows:** a port is justified when a test needs a fake. If nothing is faked, you don't need the interface.

## 9. Microservices and event-driven architecture
**Microservices:**
- **What:** independently deployable services, each owning its data and talking through APIs or events.
- **Pay off only when:** independent scaling, deployment or team ownership is blocked by one deployment.
- **Costs:**
  - Network failures (timeouts, retries, circuit breakers).
  - Distributed transactions (sagas).
  - Observability.
  - The *distributed monolith* (services that must deploy together because of shared data or chatty calls).
- **Path:** modular monolith first, then extract a well-bounded module when a measured need appears.

**Event-driven architecture:**
- **What:** producers publish facts and consumers react asynchronously.
- **Gains:** low coupling and easy extra consumers.
- **Costs:** eventual consistency, duplicate deliveries (consumers must be idempotent), ordering and tracing.
- **Durability:** an in-memory bus loses events on a crash. Use a transactional outbox or a durable broker when that matters.

## 10. Presentation patterns
MVC, MVP and MVVM organize the **presentation layer only**. They're not application architectures.
- **MVC:** a controller picks the view, which reads the model.
- **MVP:** a presenter pushes data into a passive view through an interface, which makes it very testable.
- **MVVM:** the view binds to view-model state.

In React and Next.js, the equivalent split is a hook for state and actions, pure helpers, and presentational components.
