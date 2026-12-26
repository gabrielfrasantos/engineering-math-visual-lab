---
title: "Engineering Math Visual Lab Architecture"
type: architecture
status: approved
version: 1.0.0
component: "tool-visual-lab"
date: 2026-12-26
---

# Engineering Math Visual Lab Architecture

The [design document](../design/visual-lab.md) describes the behaviour. This document names the parts and the technology.

## Decision: a web page replaces the desktop app

The lessons F1, F2 and M3 first ran in a desktop app with Qt and C++. A static web page replaces it.

| Need                                | Desktop app                                     | Web page                               |
|-------------------------------------|-------------------------------------------------|----------------------------------------|
| Use it on every device              | One installer per system, no phone              | One address                            |
| 3D                                  | Software drawing without a depth buffer         | Graphics hardware with a depth buffer  |
| Updates                             | Installer, digest check, restart                | The next visit                         |
| Run the toolbox algorithms directly | Yes                                             | No: the page has its own mathematics   |

Commit `295b526` holds the last desktop version. This repository does not maintain it.

## Parts

```mermaid
graph TD
    Page[src/page: elements, 3D renderer, storage] --> Catalogue[src/catalogue]
    Page --> Progress[src/progress]
    Progress --> Lesson
    Progress --> Problem
    Catalogue --> Implication[src/implication]
    Catalogue --> Quantifier[src/quantifier]
    Catalogue --> Axioms[src/axioms]
    Catalogue --> Corollary[src/corollary]
    Catalogue --> Proofs[src/proofs]
    Catalogue --> Linear[src/linear]
    Catalogue --> Order[src/order]
    Catalogue --> Determinant[src/determinant]
    Catalogue --> Rank[src/rank]
    Catalogue --> Equations[src/equations]
    Catalogue --> Projection[src/projection]
    Catalogue --> Eigenvectors[src/eigenvectors]
    Catalogue --> Singular[src/singular]
    Catalogue --> Conditioning[src/conditioning]
    Catalogue --> Repair[src/repair: final problem of Foundations]
    Catalogue --> Sensor[src/sensor: final problem of Matrices]
    Repair --> Problem[src/problem: final problems, ways to answer, judge]
    Repair --> Shapes
    Sensor --> Problem
    Sensor --> Shapes
    Problem --> Lesson
    Implication --> Shapes[src/shapes]
    Quantifier --> Shapes
    Axioms --> Shapes
    Corollary --> Shapes
    Proofs --> Shapes
    Linear --> Shapes
    Order --> Shapes
    Determinant --> Shapes
    Rank --> Shapes
    Equations --> Shapes
    Projection --> Shapes
    Eigenvectors --> Shapes
    Singular --> Shapes
    Conditioning --> Shapes
    Shapes --> Lesson[src/lesson: contract, step machine, scene description]
```

`src/page` is the only part that uses the browser or Three.js. The compiler enforces this: the other parts compile
without the browser types.

## Technology

| Technology       | Use                                                                    |
|------------------|------------------------------------------------------------------------|
| TypeScript       | All code, with strict checks                                           |
| Three.js         | 3D drawing                                                             |
| Vite             | Build and development server                                           |
| Vitest           | Tests of the lessons and the progress, without a browser               |
| Playwright       | Tests of the built page in a browser, with a phone and a computer size |

The page uses no framework. It has one screen, and each step replaces its content.

## Deployment

The build gives static files. Cloudflare serves them. No server code runs, and no data leaves the browser.
`cloudflare.config.ts` names the site. `public/_headers` sets its response headers. Cloudflare builds and
deploys each push to `main` with `npm run build` and `npx cf deploy ./dist`. It does not wait for the tests.
The public address is attached in Cloudflare, not in the file: a deployment without a terminal can replace a DNS record silently.
During an update, a visitor can get files of two versions for some seconds. The page then says that it did not start, and a
reload repairs it. The browser therefore checks each file at each visit and keeps no answer for a long time.
The page loads its fonts from its own address.
