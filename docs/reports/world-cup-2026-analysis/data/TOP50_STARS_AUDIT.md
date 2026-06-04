# Top 50 stars vs `players_enriched.json`

Generated: 2026-05-10

Scope: **only** players appearing in Wikipedia current squads for the **17 nations** modeled in `build_report.mjs` (`NT_PAGES`). Stars from other countries are **absent by design**, not a scrape bug.

- In list & in DB: **40 / 50**
- Missing from DB: **10** (many are non-modeled nations)
- Missing while note suggests a modeled nation (check spelling / call-up): **1**

| # | Name | Note | In DB | Matched row | Squad NT | Height in row |
|---:|---|---|---|:---:|---|:---:|
| 1 | Kylian Mbappé | France | yes | Kylian Mbappé | France | yes |
| 2 | Erling Haaland | Norway | yes | Erling Haaland | Norway | yes |
| 3 | Vinícius Júnior | Brazil | yes | Vinícius Júnior | Brazil | yes |
| 4 | Jude Bellingham | England | yes | Jude Bellingham | England | yes |
| 5 | Rodri | Spain | yes | Rodri | Spain | yes |
| 6 | Mohamed Salah | Egypt (outside 16 NT model) | no | — | — | — |
| 7 | Harry Kane | England | yes | Harry Kane | England | yes |
| 8 | Lamine Yamal | Spain | yes | Lamine Yamal | Spain | yes |
| 9 | Phil Foden | England | yes | Phil Foden | England | yes |
| 10 | Florian Wirtz | Germany | yes | Florian Wirtz | Germany | yes |
| 11 | Jamal Musiala | Germany | yes | Jamal Musiala | Germany | yes |
| 12 | Bukayo Saka | England | yes | Bukayo Saka | England | yes |
| 13 | Kevin De Bruyne | Belgium | yes | Kevin De Bruyne | Belgium | yes |
| 14 | Bruno Fernandes | Portugal | yes | Bruno Fernandes | Portugal | yes |
| 15 | Bernardo Silva | Portugal | yes | Bernardo Silva | Portugal | yes |
| 16 | Federico Valverde | Uruguay | yes | Federico Valverde | Uruguay | yes |
| 17 | Julián Alvarez | Argentina | yes | Julián Alvarez | Argentina | yes |
| 18 | Lautaro Martínez | Argentina | yes | Lautaro Martínez | Argentina | yes |
| 19 | Lionel Messi | Argentina | yes | Lionel Messi | Argentina | yes |
| 20 | Luka Modrić | Croatia | yes | Luka Modrić | Croatia | yes |
| 21 | Virgil van Dijk | Netherlands | yes | Virgil van Dijk | Netherlands | yes |
| 22 | Thibaut Courtois | Belgium | yes | Thibaut Courtois | Belgium | yes |
| 23 | Alisson | Brazil | yes | Alisson | Brazil | yes |
| 24 | Ederson | Brazil | yes | Ederson | Brazil | yes |
| 25 | Achraf Hakimi | Morocco | yes | Achraf Hakimi | Morocco | yes |
| 26 | Rafael Leão | Portugal | yes | Rafael Leão | Portugal | yes |
| 27 | Robert Lewandowski | Poland (outside 16 NT model) | no | — | — | — |
| 28 | Victor Osimhen | Nigeria (outside 16 NT model) | no | — | — | — |
| 29 | Son Heung-min | South Korea (outside 16 NT model) | no | — | — | — |
| 30 | Martin Ødegaard | Norway | yes | Martin Ødegaard | Norway | yes |
| 31 | Khvicha Kvaratskhelia | Georgia (outside 16 NT model) | no | — | — | — |
| 32 | Nicolò Barella | Italy (outside 16 NT model) | no | — | — | — |
| 33 | Alphonso Davies | Canada (outside 16 NT model) | no | — | — | — |
| 34 | William Saliba | France | yes | William Saliba | France | yes |
| 35 | Declan Rice | England | yes | Declan Rice | England | yes |
| 36 | Joshua Kimmich | Germany | yes | Joshua Kimmich | Germany | yes |
| 37 | Leroy Sané | Germany | yes | Leroy Sané | Germany | yes |
| 38 | Trent Alexander-Arnold | England | yes | Trent Alexander-Arnold | England | yes |
| 39 | Cole Palmer | England | yes | Cole Palmer | England | yes |
| 40 | Mike Maignan | France | yes | Mike Maignan | France | yes |
| 41 | Gianluigi Donnarumma | Italy (outside 16 NT model) | no | — | — | — |
| 42 | Jan Oblak | Slovenia (outside 16 NT model) | no | — | — | — |
| 43 | Manuel Neuer | Germany | no | — | — | — |
| 44 | Antonio Rüdiger | Germany | yes | Antonio Rüdiger | Germany | yes |
| 45 | David Raya | Spain | yes | David Raya | Spain | yes |
| 46 | Unai Simón | Spain | yes | Unai Simón | Spain | yes |
| 47 | Jules Koundé | France | yes | Jules Koundé | France | yes |
| 48 | Ousmane Dembélé | France | yes | Ousmane Dembélé | France | yes |
| 49 | Randal Kolo Muani | France | yes | Randal Kolo Muani | France | yes |
| 50 | Pedri | Spain | yes | Pedri | Spain | yes |

### Missing names (no row after accent-fold match)

- 6. **Mohamed Salah** — Egypt (outside 16 NT model)
- 27. **Robert Lewandowski** — Poland (outside 16 NT model)
- 28. **Victor Osimhen** — Nigeria (outside 16 NT model)
- 29. **Son Heung-min** — South Korea (outside 16 NT model)
- 31. **Khvicha Kvaratskhelia** — Georgia (outside 16 NT model)
- 32. **Nicolò Barella** — Italy (outside 16 NT model)
- 33. **Alphonso Davies** — Canada (outside 16 NT model)
- 41. **Gianluigi Donnarumma** — Italy (outside 16 NT model)
- 42. **Jan Oblak** — Slovenia (outside 16 NT model)
- 43. **Manuel Neuer** — Germany

### Notes

- **Manuel Neuer:** Often absent from the current English Wikipedia Germany “Current squad” snapshot used by the build (retirement / not listed). Treat as **Wikipedia roster scope**, not a name-matching bug.
- **Ousmane Dembélé:** Wikipedia uses accented spelling; accent-fold match aligns with `players_enriched.json`.
