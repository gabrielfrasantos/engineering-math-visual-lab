# Engineering Math Visual Lab

Interactive 3D lessons that rebuild an engineer's mathematics, from logic and proofs to matrices, control and signals:
predict, test, break, prove.

![The Determinant lesson: with "linear" off, two equal cubes get different volume factors](doc/images/determinant-break.png)

You read one claim and commit to a prediction. The controls stay locked until you do. Then you test the claim in 3D,
break its hypothesis, read the proof and answer one new question.

## Status

| Part | State |
|---|---|
| Lessons *If … then* (Foundations 1), *Every and some* (Foundations 2) and *Determinant* (Matrices 3), lesson list | Work |
| The other 11 lessons, the two final problems, reviews | Not started |
| Saved progress, with export, import and erase | Works |
| Installers, updates, own font | Not started |

The [design document](doc/design/visual-lab.md) describes the complete app.

## Build and run

You need CMake 3.24, Ninja, a C++20 compiler and Qt 6. On Ubuntu:

```bash
sudo apt-get install -y ninja-build qt6-base-dev libgl1-mesa-dev
```

```bash
cmake --preset host && cmake --build --preset host-Release
```

```bash
./build/host/lab/app/Release/engineering-math-visual-lab
```

If the app does not start, add `--safe-start`: it ignores the saved window layout and progress, and saves neither. *Help ▸ Open Log Folder* shows the log.

## Test

```bash
cmake --build --preset host-Debug && ctest --preset host
```

## Built on

- [numerical-toolbox-cpp](https://github.com/embedded-pro/numerical-toolbox-cpp) computes every number on the screen.
- [ui-cpp](https://github.com/embedded-pro/ui-cpp) draws the 3D scene.
