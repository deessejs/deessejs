# RFC design sources and findings

This reference records primary-source patterns that informed the DeesseJS RFC authoring system. Proposal status below is the status shown by the official page, checked 2026-12-22. “Final” or “Accepted” describes that community's proposal lifecycle; it does not prove that the behavior is available in this repository or is still the best current reference. Several final PEP pages explicitly point to newer canonical documentation.

## Python PEPs

| Source and page status | Concrete evidence useful to authors |
| --- | --- |
| [PEP 827: Type Manipulation](https://peps.python.org/pep-0827/) Draft, Standards Track, Python 3.16, requires PEP 849 | Separates use cases, grammar, type operators, union lifting, and runtime evaluation; pairs tutorials with alternatives and rejected ideas. Good evidence that examples and precise semantics should build on one another, and that dependency metadata is explicit. |
| [PEP 823: None-aware access operators](https://peps.python.org/pep-0823/) Draft, Standards Track, Python 3.16 | Defines “optional” versus “missing” before syntax; then gives motivation, grammar/AST effects, chaining, caveats, deferred ideas, and rejected approaches. |
| [PEP 821: Unpacking TypedDicts in Callable hints](https://peps.python.org/pep-0821/) Draft, Standards Track | Separates goals, alternatives, tradeoffs, semantics, examples, compatibility, teaching, and reference implementation. The examples distinguish optional keyword parameters from extra keyword arguments and discuss PEP 728 interaction. |
| [PEP 483: Theory of Type Hints](https://peps.python.org/pep-0483/) Final, Informational | Builds a conceptual foundation using notation, subtyping, gradual typing, generics, and variance. It is conceptual background rather than a feature proposal. |
| [PEP 482: Literature Overview for Type Hints](https://peps.python.org/pep-0482/) Final, Informational | Compares existing approaches across Python and other languages. Prior-art evidence should inform, not replace, a later decision's local requirements and rationale. |
| [PEP 604: Union syntax `X \| Y`](https://peps.python.org/pep-0604/) Final, Standards Track, Python 3.10 | Makes objections/responses explicit, compares three alternatives, and includes a reference implementation. The page points to canonical current documentation. |
| [PEP 646: Variadic Generics](https://peps.python.org/pep-0646/) Final, Standards Track, Python 3.11 | Uses shape-typing examples and sections on grammar, implementation implications, alternatives, and use cases. The page is historical and points to current documentation. |
| [PEP 673: `Self` type](https://peps.python.org/pep-0673/) Final, Standards Track, Python 3.11 | Preserves a rejected inference alternative and points to current specifications/docs, demonstrating both design history and canonical-source drift. |
| [PEP 589: TypedDict](https://peps.python.org/pep-0589/) Final, Standards Track, Python 3.8 | Specifies usage and supported/unsupported operations, then rejected alternatives; current references are linked from the PEP. |
| [PEP 586: Literal Types](https://peps.python.org/pep-0586/) Final, Standards Track, Python 3.8 | Defines legal/illegal parameters and runtime/type-checking behavior, then explores interactions with overloads, generics, enums, narrowing, and rejected/out-of-scope ideas. |
| [PEP 557: Data Classes](https://peps.python.org/pep-0557/) Final, Standards Track, Python 3.7 | Gives detailed field and inheritance behavior, evaluates `namedtuple`, `typing.NamedTuple`, and `attrs`, and uses concrete examples. It separately notes an implementation repository. |
| [PEP 677: Callable Type Syntax](https://peps.python.org/pep-0677/) Rejected, Standards Track | Still useful as evidence: compares syntax families and runtime options and preserves rejected alternatives. Rejected proposals are prior art, not accepted direction. |
| [PEP 1: PEP Purpose and Guidelines](https://peps.python.org/pep-0001/) Active, Process | Distinguishes PEP types and workflow; defines `Requires`, `Replaces`, `Superseded-By`, and `Resolution` metadata; asks authors to record rejected ideas and recommends prototyping where practical. |
| [PEP 12: Sample reStructuredText PEP Template](https://peps.python.org/pep-0012/) Active, Process | Provides reusable scaffolding including implementation state, rejected ideas, open issues, and history. It explicitly separates formatting from PEP 1's content guidance. |

The lifecycle signals are not interchangeable. PEP 827's `Requires` header, PEP 823's prose prerequisites, and final PEPs' links to current canonical docs communicate different things: formal dependency, narrative prerequisite, and later reference evolution. Inspect each separately. Do not copy PEP status fields, syntax, or governance into DeesseJS documents.

## Rust RFC process and examples

- [Rust RFC Book](https://rust-lang.github.io/rfcs/) and [RFC process](https://rust-lang.github.io/rfcs/0002-rfc-process.html): an RFC is a consensus process for substantial changes. Merging makes it “active,” meaning it may be implemented; active is not a guarantee of implementation or merge into Rust.
- [Official Rust RFC template](https://github.com/rust-lang/rfcs/blob/main/0000-template.md): Summary, Motivation, Guide-level explanation, Reference-level explanation, Drawbacks, Rationale and alternatives, Prior art, Unresolved questions, Future possibilities. It asks for concrete use cases, examples, corner cases, interactions, and implementation clarity. Its teaching-then-reference split is useful, but the section list is not a DeesseJS mandate.
- [RFC 2000: Const Generics](https://rust-lang.github.io/rfcs/2000-const-generics.html): begins from array-length limitations and consequences, then introduces the concept and detailed design. The [source](https://github.com/rust-lang/rfcs/blob/main/text/2000-const-generics.md) includes a const-generic rectangular array example.
- [RFC 1598: Generic Associated Types](https://rust-lang.github.io/rfcs/1598-generic_associated_types.html): starts with a `StreamingIterator` use case and explains the lifetime constraint that blocks it before specifying the mechanism.

## Applied findings

These sources support a few practices, not a universal template: make a concrete failure legible before proposing a mechanism; teach the abstraction through a real example and then pin down semantics and interactions; keep alternatives and rejected ideas discoverable; record dependencies, status, resolution, and supersession separately; and link current canonical references when a proposal page has become historical. A reference implementation is feasibility evidence, not proof of release. A merged or final proposal is not proof of current runtime behavior. Python and Rust process roles are local to those communities and must not be copied as DeesseJS approval policy.

## DeesseJS retrospective source limits

The task supplied Nuclino links for RFC 43, a Study Phase map, and a Five-Pass proposal; direct requests returned the Nuclino application shell without item contents. The Nuclino connector is not exposed in this session. RFC 31 was named but no direct item link was provided. Therefore this guide does not claim a retrospective finding about RFC 31 or RFC 43. The requested subject areas (Vercel deployment lifecycle, environment variables, CLI/API/MCP, trust boundaries, and public-resource/database protection) are incorporated as prompts in the authoring system and worked example, not attributed to unread RFC text.
