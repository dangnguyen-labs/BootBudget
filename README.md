# BootBudget

Find hidden default waits in QNX SDP 8.0 mkifs startup scripts before building an image. This dependency-free host tool reads text locally. It never executes commands from a buildfile.

## Run on Windows, Linux or macOS

Use Node.js 18 or newer. No package installation or build step is needed. Tested on Windows with Node.js 26.13.1. Target input is a QNX 8.0 mkifs buildfile for hardware or QEMU. No target is required for static analysis.

    node test.cjs
    node budget.cjs sample.build --max=10
    node budget.cjs sample.build --json

The sample intentionally exceeds ten seconds. At lines 4 and 6 the implicit wait is five seconds each. Line 5 adds 1.5 seconds. Review the devices and their startup dependencies before changing any timeout. The sum is a configuration metric, not measured boot time or a bound on total boot time.

Exit 0 means the recognized sum is within budget or no budget was set. Exit 1 means over budget. Exit 2 means the tool detected input that needs review or could not read the file. The JSON report gives source lines, per-command and cumulative seconds, defaults and review notes.

## Scope

Handles inline [+script] blocks with the opening brace on the declaration line and a standalone closing brace. Accepts built-in waitfor and reopen with literal absolute paths and decimal tenths. Bare reopen uses /dev/console. External commands, conditional execution, inherited attributes, macros, nested includes, quoted paths and other commands are outside the model. Some unsupported forms may be skipped silently. Use mkifs for full validation. The sample is a synthetic excerpt. No QNX target boot was performed.

[QNX 8.0 mkifs reference](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.utilities/topic/m/mkifs.html)
