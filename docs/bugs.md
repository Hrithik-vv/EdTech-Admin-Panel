# Defect log

| ID | Test | Severity | Reproduction and observed result | Expected | Change and retest |
|---|---|---|---|---|---|
| B01 | T06 | High | Save a new draft and open Modules. The editor retained the empty form until refresh. | Five editable slots immediately | Closed in local 1.0.0. Editor now remounts on the resolved course ID. Browser filled all five slots and published. |
| B02 | T27 | High | Staff navigation referenced an undeclared route ID during the first B01 fix. | Dashboard opens after login | Closed in local 1.0.0. Bound the ID from route context. Rechecked all staff routes in Chromium. |

For new defects record the owner, build, date, steps, expected and actual behaviour, evidence and retest status. Keep release decisions separate from the local test logs.
