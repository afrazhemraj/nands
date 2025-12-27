# nands: a puzzle game based on logic gates

A daily, browser-based logic puzzle game where players build circuits using abstracted logic gates to achieve a target output. 

---

## 🧩 Gameplay Overview

Each puzzle presents:

- **Inputs** – fixed boolean sources (ON/OFF), shown as colored circles  
- **Outputs** – target nodes that must evaluate to specific values  
- **Gate Tray** – a fixed set of logic gates that **must all be used**  
- **Workspace** – a snap-to-grid board where players place gates and draw connections

Your goal is to **wire all components together** so that the circuit evaluates to the target output(s).

---

## ⚙️ Logic Gates

| Gate | Symbol | Behavior |
|-----|-------|----------|
| AND (`MIX`) | `+` | Output is ON if both inputs are ON |
| OR (`SWITCH`) | `∨` | Output is ON if either input is ON |
| XOR | `≠` | Output is ON if inputs differ |
| NOT (`INVERT`) | `!` | Output is the inverse of input |

All gates are rendered as **circular tokens** with intuitive symbols rather than traditional logic diagrams.

---

## 🔗 Wiring Rules (Important!)

The game enforces strict wiring constraints to ensure meaningful solutions:

- ✅ **Each input port accepts only one wire**
- ✅ **Sources may fan out** (one source → multiple gates)
- ❌ **Gate outputs may NOT fan out**
- ❌ **A single source may NOT feed multiple inputs of the same gate**
- ❌ **Each required gate input must be connected before running**

These rules prevent trivial solutions and encourage structured reasoning.

---

## ▶️ Running a Puzzle

The **Run** button becomes available only when:

- All tray gates are placed
- All required gate inputs are connected
- All outputs are connected

When run:
- Signals propagate through the circuit
- Wires and ports visually indicate ON/OFF state
- Outputs are compared against their targets
- A puzzle is marked **Solved** only if all targets match