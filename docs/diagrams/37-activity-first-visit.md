# 37. First visit: language, theme and opening

What the site decides while a customer page loads (step 3.7a). No page address carries the language,
and nothing reloads afterwards.

## Activity

```mermaid
flowchart TD
  start([A customer page is requested]) --> cookie{Language cookie?}
  cookie -- vi --> viet[Server renders Vietnamese]
  cookie -- none or en --> eng[Server renders English]
  viet --> theme
  eng --> theme
  theme{Saved theme?} -- yes --> saved[Use it]
  theme -- no --> device[Follow the device setting]
  saved --> seen
  device --> seen
  seen{Opening already shown in this visit?} -- yes --> page[Page fades in]
  seen -- no --> less{Device asks for less motion?}
  less -- yes --> page
  less -- no --> splash[Croissant draws itself, name rises]
  splash -- click, Escape or about 2 s --> lift[Curtain lifts]
  lift --> page
  page --> nav{Moves to another page?}
  nav -- yes --> loading[Skeleton while data is not there] --> page
  nav -- no --> done([Done])
```
