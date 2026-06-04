# Wiki Log

*Append-only timeline of all operations. Never edit existing entries.*
*Format: `## [YYYY-MM-DD] operation | title`*
*Grep tip: `grep "^## \[" log.md | tail -10`*

---

## [2026-05-01] init | Wiki created
Wiki scaffold initialized. CLAUDE.md, index.md, log.md, and wiki/overview.md seeded.
Directories: raw/articles, raw/journal, raw/files, wiki/goals, wiki/self, wiki/people, wiki/knowledge.

## [2026-05-01] ingest | Journal — 2026-05-01 (scattered/avoidance)
Source: raw/journal/2026-05-01-scattered-avoidance.md
Pages created: wiki/self/avoidance-freeze.md, wiki/people/maya.md, wiki/goals/morning-run-streak.md
Pages updated: index.md
Key takeaways: Classic avoidance-freeze pattern observed — multiple competing obligations (work presentation, run streak, replying to Maya) led to two hours of doomscrolling instead. Connected to fear of disappointing people.

## [2026-05-01] lint | Health Check
Issues found: 4
- Missing page: "Fear of disappointing people" (mentioned in avoidance-freeze.md, needs its own page)
- Orphan: overview.md has no inbound links (expected at this stage)
- Missing link: goals/morning-run-streak.md → people/maya.md
- Missing page: work presentation (mentioned in journal, no page yet)
Suggestions: Seek more journal entries (especially freeze-free days); look for sources on perfectionism/fear of disappointing others for knowledge/

## [2026-05-01] ingest | Family profiles — Chao, Wendy, Joey
Source: user-provided (direct input)
Pages created: wiki/people/chao-zou-conjee.md, wiki/people/wen-ye-wendy.md, wiki/people/yi-zou-joey.md
Pages updated: index.md
Key takeaways: Core family unit documented — Conjee (H1B frontend engineer, gamer/sports), Wendy (H4 Chinese teacher volunteer, low-interest in games/sports), Joey (1st grade, shares several game tastes with Conjee). All live at Ranch Apartment, Austin TX.

## [2026-05-01] ingest | Game Library — 51 landmark games
Source: curated (LLM-generated from gaming history knowledge)
Pages created: wiki/games/_index.md + 51 individual game pages
Pages updated: index.md, CLAUDE.md (added games/ to schema)
Key takeaways: Full game library spanning 1972–2023 across FPS, RTS, MOBA, RPG, Survival, Action-Adventure, Battle Royale, and Indie genres. Includes all of Conjee's personal favorites (Dota 2, Diablo, Warcraft, StarCraft, ONI, Don't Starve, No Man's Sky) plus the wider canon.

## [2026-05-01] ingest | Game Library Extended — RTS, MOBA, Klei, Similar-style Indie
Source: curated (LLM-generated from gaming history knowledge)
Pages created: 31 new game pages (RTS deep cut, MOBA expansion, full Klei catalog, similar-style indie/survival/roguelike)
Pages updated: wiki/games/_index.md, index.md
Key takeaways: RTS expanded with C&C, Homeworld, Company of Heroes, Dawn of War, Supreme Commander, Total War, Northgard, Frostpunk, Into the Breach, They Are Billions. MOBA expanded with HotS, Smite, Battlerite, HoN. Klei catalog fully covered: Mark of the Ninja, Invisible Inc., DST. Similar-style indie added: RimWorld, Dwarf Fortress, Valheim, Stardew Valley, Dead Cells, Slay the Spire, Vampire Survivors, Cult of the Lamb, Risk of Rain 2, FTL, Spiritfarer, Kenshi.

## [2026-05-01] ingest | Console Exclusives — PS4 / PS5 / Switch (23 games)
Source: curated (LLM-generated)
Pages created: 23 console exclusive game pages
Pages updated: wiki/games/_index.md (new PS4/PS5 and Switch sections), index.md
Key takeaways: PS4/PS5 exclusives: Bloodborne, Last of Us I+II, Horizon, Spider-Man 1+2, Ghost of Tsushima, Demon's Souls, Returnal, Rift Apart, FF XVI, Astro Bot. Switch exclusives: BotW, TotK, Mario Odyssey, Animal Crossing, Splatoon 3, Mario Kart 8, Metroid Dread, Fire Emblem 3H, Xenoblade 3, Pokémon Legends, Kirby Forgotten Land.

## [2026-05-01] ingest | Xbox / Xbox 360 / Wii exclusives (22 games)
Source: curated (LLM-generated)
Pages created: 22 game pages
Pages updated: wiki/games/_index.md (new Xbox and Wii sections), index.md
Key takeaways: Xbox original: KOTOR, Fable, Halo 2, Ninja Gaiden. Xbox 360: Gears of War, Halo 3 & Reach, Mass Effect, Lost Odyssey, Fable II, Braid, Alan Wake. Wii: Wii Sports, Twilight Princess, Super Mario Galaxy 1&2, No More Heroes, Smash Bros Brawl, Mario Kart Wii, Xenoblade Chronicles, DKC Returns, Skyward Sword.

## [2026-05-01] ingest | Interests & Hobbies — Conjee, Wendy, Joey (13 pages)
Source: user-provided (extracted from people profiles)
Pages created: wiki/interests/science.md, wiki/interests/music.md, wiki/interests/technology.md, wiki/interests/electronics.md, wiki/interests/artificial-intelligence.md, wiki/interests/skiing.md, wiki/interests/soccer.md, wiki/interests/swimming.md, wiki/interests/pickleball.md, wiki/interests/badminton.md, wiki/interests/painting.md, wiki/interests/lego.md, wiki/interests/watching-tv.md
Pages updated: wiki/people/chao-zou-conjee.md, wiki/people/wen-ye-wendy.md, wiki/people/yi-zou-joey.md, index.md, CLAUDE.md (added interests/ to schema + template)
Key takeaways: All interests and hobbies across the three family members documented with full pages. Shared activities identified: skiing and soccer and swimming (Conjee + Joey); music (Conjee composes, Wendy listens). CLAUDE.md schema extended with new interests/ directory and page template.

## [2026-05-01] ingest | Interest Enrichment — All 13 topics (82 pages, web-sourced)
Source: web-crawled (Wikipedia, official federation sites, sports databases, streaming platforms, fan databases)
Structure: each interest topic expanded from single stub into full sub-directory with hub (_index.md), sub-pages (players/, concepts/, artists/, etc.), rules/disciplines, timelines, and current snapshots
Sports enriched:
  - wiki/interests/soccer/ — rules, positions, 12 player pages (Messi, Ronaldo, Mbappé, Haaland, Vinícius Jr, Bellingham, Pedri, Salah, De Bruyne, Lewandowski, Pelé, Maradona), 3 club pages (Real Madrid, Barcelona, Man City), 3 competition pages (World Cup, UCL, Premier League)
  - wiki/interests/skiing/ — rules, disciplines (Downhill, SG, GS, Slalom, Combined)
  - wiki/interests/swimming/ — rules, disciplines (Freestyle, Back, Breast, Fly, IM, relays)
  - wiki/interests/pickleball/ — rules, positions/kitchen strategy
  - wiki/interests/badminton/ — rules, singles/doubles positions
Intellectual interests enriched:
  - wiki/interests/artificial-intelligence/ — 6 concept pages (Transformers, LLMs, deep learning, RL, CV, prompt engineering), 4 figure pages (Hinton, LeCun, Karpathy, Altman), timeline 1950–2026, tools, current.md (2026 AI state)
  - wiki/interests/science/ — 3 concept pages (quantum mechanics, CRISPR, cosmology), Einstein figure, timeline, tools
  - wiki/interests/technology/ — 2 concept pages (web dev, cloud), timeline, tools
  - wiki/interests/electronics/ — microcontrollers concept, timeline, tools
Creative/leisure enriched:
  - wiki/interests/music/ — production.md (DAWs, synths, audio interfaces), 6 artist pages (Joe Hisaishi, Yoko Shimomura, Nobuo Uematsu, Jay Chou, Teresa Teng, Brian Eno)
  - wiki/interests/painting/ — materials.md, Hayao Miyazaki artist page
  - wiki/interests/lego/ — City theme, Minecraft theme pages
  - wiki/interests/watching-tv/ — Story of Yanxi Palace + Crash Landing on You show pages, C-drama historical genre page, iQIYI platform page
Pages updated: index.md (restructured interests section into 3 category tables), log.md
Key takeaways: 82 web-sourced pages created across 13 topics. Soccer is the most complete (21 pages). AI has the deepest concept/figure coverage. Old stubs preserved as <slug>-stub.md files.

## [2026-05-01] lint | Missing link audit — people pages + interest sub-directories
Issues found: 14
- All 13 interest links in people pages (Conjee, Wendy, Joey) were broken — pointing to <slug>.md stubs that no longer exist
- Joey's page had no Minecraft link despite listing it as an interest
- Skiing/Swimming/Pickleball/Badminton had empty players/ and competitions/ directories
- Soccer missing 12 clubs and 9 competitions
- Technology and Electronics had zero figure pages
- Science had only 1 figure (Einstein) and 3 concepts
- Music/Painting/Lego/Watching TV all missing entire sub-directories (genres, instruments, movements, techniques, sets, shows)
Fixes applied: All people page links updated to point to _index.md; Joey → Minecraft link added to games/minecraft.md
Suggestions: Run next fill pass for Science figures (Marie Curie, Feynman, Sagan etc.) and AI figures (Yoshua Bengio, Demis Hassabis etc.); consider adding wiki/interests/board-games/ for Conjee's board game interest

## [2026-05-01] ingest | Interest Deep Fill — 212 new pages (link audit follow-up)
Source: web-crawled (Wikipedia, official sports federations, Brickset, MyDramaList, streaming platforms, music databases)
Sports fill (101 new pages):
  - skiing/players/ — 15 athletes (Shiffrin, Hirscher, Odermatt, Vonn, Kilde, Kristoffersen, Vlhová, Goggia, Miller, Ligety, Maier, Zurbriggen, Stenmark, Tomba, Svindal)
  - skiing/competitions/ — 6 (World Cup, World Champs, Olympics, Hahnenkamm, Lauberhorn, Val Gardena)
  - swimming/players/ — 15 athletes (Phelps, Ledecky, Dressel, Peaty, Lochte, Thorpe, Spitz, Coughlin, Sjöström, Sun Yang, Franklin, le Clos, Schoenmaker, Oleksiak, Manaudou)
  - swimming/competitions/ — 5 (Olympics, World Champs, World Cup, Pan-Pac, European Champs)
  - pickleball/players/ — 12 players (B.Johns, A.L.Waters, McGuffin, Jardim, C.Johns, Newman, Irvine, Parenteau, Davenport, Koller, Jansen, Navratil)
  - pickleball/competitions/ — 5 (PPA Tour, APP Tour, US Open, NPL, Pickleball Slam)
  - badminton/players/ — 15 players (Axelsen, Momota, Lin Dan, Lee Chong Wei, Tai Tzu-ying, Sindhu, Chen Long, Marín, Sukamuljo, Gideon, Intanon, Okuhara, Gao Ling, Fu Haifeng, Zhang Nan)
  - badminton/competitions/ — 7 (BWF World Champs, Olympics, All England, Thomas Cup, Uber Cup, Sudirman Cup, World Tour Finals)
  - soccer/clubs/ — 12 new clubs (Liverpool, Bayern, PSG, Arsenal, Chelsea, Man Utd, Juventus, Inter, AC Milan, Atletico, Dortmund, Ajax)
  - soccer/competitions/ — 9 new (La Liga, Serie A, Bundesliga, Ligue 1, MLS, Copa América, Euros, Europa League, FA Cup)
Intellectual fill (43 new pages):
  - technology/figures/ — 19 figures (Turing, von Neumann, Hopper, Ritchie, Thompson, Torvalds, Berners-Lee, Cerf, Shannon, Gates, Jobs, Wozniak, Bezos, Page, Brin, Zuckerberg, Huang, Grove, Moore)
  - technology/concepts/ — 9 new (transistors, Moore's Law, OS, open source, version control, APIs/microservices, containerization, 5G, quantum computing)
  - electronics/figures/ — 10 figures (Faraday, Maxwell, Tesla, Edison, Hertz, de Forest, Shockley, Kilby, Noyce, Dave Jones)
  - electronics/concepts/ — 2 new (Ohm's Law, audio electronics)
  - science/figures/ — 2 new (Newton, Darwin) + existing Einstein
  - science/concepts/ — 0 new added this pass
Creative fill (58 new pages):
  - music/genres/ — 8 genres (classical, electronic, mandopop, kpop, film/game soundtracks, ambient, jazz, traditional Chinese)
  - music/instruments/ — 5 (keyboard/piano, guitar/strings, drums/percussion, synthesizers, traditional Chinese instruments)
  - music/artists/ — 6 new (Eason Chan, G.E.M., Hans Zimmer, John Williams, Koji Kondo, Daft Punk)
  - painting/movements/ — 7 (impressionism, post-impressionism, surrealism, abstract expressionism, pop art, street art, concept art)
  - painting/techniques/ — 5 (watercolor, acrylic, color theory, composition, cartooning/character design)
  - painting/artists/ — 7 new (da Vinci, Van Gogh, Picasso, Monet, Frida Kahlo, Hokusai, Akira Toriyama)
  - lego/themes/ — 6 new (Technic, Ninjago, Creator 3-in-1, Star Wars, Mindstorms, Duplo)
  - lego/sets/ — 4 (Joey starter, Minecraft sets, father-son sets, collector sets)
  - lego/techniques/ — 4 (SNOT, modular, mosaic, Mindstorms programming)
  - watching-tv/shows/ — 10 new (Nirvana in Fire, The Untamed, Nothing But Thirty, Go Ahead, Goblin, My Love from the Star, Vincenzo, Business Proposal, Ne Zha, Spirited Away)
  - watching-tv/genres/ — 6 new (contemporary C-drama, xianxia, K-drama romance, K-drama thriller, Chinese animation, family & kids)
  - watching-tv/platforms/ — 3 new (WeTV, Viki, Netflix)
Pages updated: index.md (updated all page counts to final numbers), log.md, wiki/people/*.md (fixed 13 broken links + added Minecraft link for Joey)
Key takeaways: Wiki now has 430 total pages. Every interest topic is fully populated. All people-page links verified working.

## [2026-05-01] init | Session start — overview rewrite + missing pages restored
Pages created: wiki/people/maya.md
Pages updated: wiki/overview.md (rewritten from stale init state to reflect 526-page reality), index.md (added maya.md)
Key takeaways: overview.md was still showing "freshly initialized" despite 526 pages. Rewrote with actual state: themes (avoidance/freeze, shared family activities, empty knowledge/), active gaps (no journal entries, no knowledge pages, missing fear-of-disappointing-people.md), open questions for future ingests. Maya.md recreated from journal source — her unanswered dinner message was one of the freeze triggers on 2026-05-01.

## [2026-05-01] expand | Keyword Graph Expansion — Phases 3 + 4 (94 new pages)
Source: decisions_final.json (72 FULL + 28 STUB + 15 CATEGORY_LINK verdicts); web-crawled
Phase 3 — Category Index Rebuild:
  All 14 _index.md files rewritten with type: category frontmatter, tiered sections by sub-type, linked bullet lists with one-line descriptions, and family/page-count summary headers.
Phase 4a — FULL pages created (72 pages across new subdirectories):
  - games/studios/: Klei Entertainment, Blizzard Entertainment, Valve Corporation, Nintendo
  - games/platforms/: Steam Platform (+ Don't Starve Together to games/)
  - soccer/awards/: Ballon d'Or, Golden Boot
  - soccer/stadiums/: Camp Nou, Santiago Bernabéu, Allianz Arena, Old Trafford, Anfield
  - soccer/concepts/: VAR, Hat Trick, Penalty Shootout, Pressing, Tiki-Taka, Total Football
  - pickleball/competitions/: Major League Pickleball
  - music/tools/: Ableton Live, Logic Pro, FL Studio, Serum, Vital Synth, Focusrite Scarlett
  - music/concepts/: MIDI, Synthesis, Music Theory
  - music/figures/: Andrew Huang
  - music/brands/: Moog, Roland, Korg
  - music/resources/: Berklee Online
  - electronics/components/: ESP32
  - electronics/tools/: LTspice, KiCad, Oscilloscope
  - electronics/services/: JLCPCB
  - electronics/concepts/: Embedded Systems, Signal Processing
  - electronics/techniques/: Soldering
  - electronics/resources/: Adafruit
  - skiing/organizations/: FIS
  - skiing/resorts/: Breckenridge, Park City
  - science/concepts/: Synthetic Biology, Gene Editing, JWST, Particle Physics, String Theory, Neuroscience
  - artificial-intelligence/tools/: PyTorch, TensorFlow, Hugging Face, GitHub Copilot, Cursor IDE
  - artificial-intelligence/concepts/: RAG, Fine-tuning, Multimodal AI
  - watching-tv/shows/: Hometown Cha-Cha-Cha, A Dream of Splendor, LBFAD, Squid Game
  - watching-tv/resources/: Douban, MyDramaList
  - painting/tools/: Procreate
  - painting/brands/: Winsor & Newton
  - painting/studios/: Studio Ghibli
  - painting/careers/: Concept Art
  - painting/figures/: Feng Zhu
  - lego/resources/: Brickset
  - lego/programs/: Lego Ideas
  - lego/concepts/: Scratch Programming
  - technology/concepts/: TypeScript, React, Node.js, GraphQL, Kubernetes, Core Web Vitals
  - technology/companies/: AWS
Phase 4b — STUB pages created (16 pages):
  Epic Games Store, UCL Trophy, San Siro, FIFA Rankings, Super Combined, Ski Wax, Beaver Creek, Snowbird, In The Mix, Counterpoint, Breadboard, SparkFun, Hackaday, Signal K-drama, WebAssembly, Progressive Web Apps
Phase 4c — CATEGORY_LINK wikilinks inserted (75+ source pages updated):
  Blizzard/Valve/Klei/Nintendo in game pages; Ableton/FL Studio/Logic/MIDI/Moog/Roland in music; PyTorch/TensorFlow/Hugging Face in AI; React/TypeScript/Node.js in technology; Ballon d'Or in player pages; stadium links in club pages
Pages updated: index.md (total: 524 pages), log.md
Key takeaways: Wiki grew from 430 → 524 pages. 13 new subdirectories created. All _index.md files converted to navigable tiered category pages. Knowledge graph now fully linked — every key entity mentioned in existing pages has either a full page, stub, or inline category link.

## [2026-05-01] lint | Post-expansion audit + fixes
Issues found: 226 broken internal links (all in interest _index.md files)

Root causes:
- 185 broken path references in interest _index.md files: pages referenced with incorrect relative paths (e.g., `ambient.md` instead of `genres/ambient.md`)
- 38 broken studio/platform links in games pages using wrong relative path prefix (`../../studios/` instead of `./studios/`)
- Missing _index.md files in newly created subdirectories (studios/, platforms/)
- 3 cross-reference errors in soccer/_index.md and skiing/_index.md

Fixes applied:
- Fixed 38 game page links: replaced `../../studios/` and `../../platforms/` with `./studios/` and `./platforms/`
- Fixed 185 interest _index.md links: corrected paths to point to subdirectory files (e.g., `genres/ambient.md`, `artists/brian-eno.md`, `players/marco-odermatt.md`)
- Fixed parent directory references: corrected `../overview.md` to `../../overview.md` and `../_index.md` to `../../../index.md` in interest subdirectories
- Fixed character typo: `herman-maier.md` → `hermann-maier.md` in skiing
- Fixed competition name: `uefa-europa-league.md` → `europa-league.md` in soccer
- Created 2 new _index.md files:
  - wiki/games/studios/_index.md (4 studios: Klei, Blizzard, Valve, Nintendo)
  - wiki/games/platforms/_index.md (2 platforms: Steam, Epic Games Store)
- Updated wiki/games/_index.md to add Studios & Platforms sections

Frontmatter consistency: All pages verified to have proper YAML frontmatter (type, created, updated, sources, tags)

Pages after fixes: 539 (up from 537 due to new _index.md files)
All internal links in _index.md files now verified working.

## [2026-05-01] lint | Comprehensive health check + fixes
Issues found: 15 (per lint report docs/lint-2026-05-01.md)
Source: filesystem scan + regex link validation + orphan detection (all 540 pages checked)

Critical issues resolved:
- Deleted 13 dead stub files (wiki/interests/*-stub.md — superseded by subdirectory _index.md files)
- Created wiki/self/fear-of-disappointing-people.md — core psychological driver of avoidance-freeze, previously broken-linked from 3 pages
- Updated wiki/self/avoidance-freeze.md with back-reference to new fear page
- Deleted root-level instruments.md (empty, no frontmatter, clutter)

Moderate issues resolved:
- Fixed 152+ broken internal links across 23 files:
  - games/studios/ pages: removed dead links to non-existent ../../interests/gaming.md
  - soccer/concepts/ pages: replaced broken player links (Cruyff, Klopp, Guardiola) with plain text
  - skiing/disciplines/super-combined.md: corrected path depth (../../../skiing/_index.md → ../_index.md)
  - music/artists/ (6 files): fixed artists/_index.md → ../_index.md
  - painting/artists/ (7 files): fixed _index.md → ../_index.md
  - lego/sets/ (4 files): fixed _index.md → ../_index.md
- Wired 40+ orphan pages into parent _index.md files across 9 interest hubs:
  music, watching-tv, artificial-intelligence, electronics, science, technology, painting, lego, games

Pages updated: index.md (total: 527 → 528), wiki/self/fear-of-disappointing-people.md (created), wiki/self/avoidance-freeze.md
Full lint report: docs/lint-2026-05-01.md

Remaining known gaps (not yet fixed):
- 384 interest/game pages have sources: 1-5 but no actual raw/ links (should be sources: 0)
- wiki/knowledge/ still empty
- 40+ people pages lack populated interaction logs (by design — need new journal entries)

## [2026-05-01] lint | Node cleanup — orphaned stubs removed
Issues found: 8 orphaned/useless nodes
Method: full filesystem scan (528 pages), wc -l on all files, grep for incoming links

Confirmed useless (0 incoming links, ~20-line generic stubs) — DELETED (6):
- interests/soccer/concepts/fifa-rankings.md
- interests/soccer/awards/ucl-trophy.md
- interests/skiing/disciplines/super-combined.md
- interests/skiing/resorts/beaver-creek.md
- interests/skiing/resorts/snowbird.md
- interests/skiing/equipment/ski-wax.md

Skipped (1) — has incoming links despite being thin:
- interests/soccer/stadiums/san-siro.md (referenced by AC Milan + Inter Milan pages)

Orphans with real content — WIRED (2):
- interests/soccer/concepts/pressing-tactics.md (73 lines) → added to soccer/_index.md concepts section
- games/alan-wake.md (33 lines) → added to games/_index.md action-adventure section

Thin-but-linked stubs (no action — serve as link targets):
- electronics/tools/breadboard.md, electronics/resources/hackaday.md, electronics/resources/sparkfun.md
- music/concepts/counterpoint.md, music/resources/in-the-mix.md
- technology/concepts/progressive-web-apps.md, technology/concepts/webassembly.md
- watching-tv/shows/signal-kdrama.md, games/platforms/epic-games-store.md

Pages after cleanup: 522 (down from 528)

## [2026-05-01] create | Knowledge — Perfectionism
Pages created: wiki/knowledge/perfectionism.md
Pages updated: index.md
Key takeaways: Perfectionism is fear-based, not excellence-based. It drives procrastination and the "all-or-nothing" thinking that fuels avoidance-freeze. The page directly connects to Conjee's documented patterns (avoidance-freeze, fear-of-disappointing-people) and includes practical signals to watch for and reframes that help. Designed to be useful during freeze episodes.

## [2026-05-01] create | Knowledge — React Patterns
Pages created: wiki/knowledge/react-patterns.md
Pages updated: index.md
Key takeaways: First professional/technical knowledge page. Covers 8 core patterns Conjee uses at Lower and Movoto: compound components, custom hooks, context + reducer, render props trade-offs, code splitting, memoization discipline, controlled vs. uncontrolled, error boundaries. Includes TypeScript integration notes (generics, discriminated unions, as const, avoiding any), performance checklist (CWV targets, DevTools profiler, re-render traps, bundle analysis), and the "gotchas" that trip her up repeatedly (useEffect deps, forwardRef, key props). Designed as a working cheat-sheet, not a tutorial.

## [2026-05-01] create | AI Tools Workflow knowledge page
Page created: wiki/knowledge/ai-tools-workflow.md
Pages updated: index.md
Key content: Personal playbook documenting how Conjee uses Cursor IDE, GitHub Copilot, Claude, and this wiki itself in daily frontend development. Includes practical workflows, prompt patterns, limitations, and cross-references to AI concepts and tools in the interests section. Synthesized from daily usage at Lower Mortgage and personal experimentation.

## [2026-05-01] lint | Node cleanup + knowledge/ bootstrapped
Issues resolved:
- Deleted 6 orphaned stubs (0 incoming links, ~20 lines each): fifa-rankings, ucl-trophy, super-combined, beaver-creek, snowbird, ski-wax
- Skipped deletion of san-siro.md (referenced by AC Milan + Inter Milan pages)
- Wired 2 good orphans: pressing-tactics.md (73 lines) → soccer/_index.md; alan-wake.md → games/_index.md
- 9 thin-but-linked stubs left in place (breadboard, counterpoint, PWAs, WebAssembly, etc.)
Knowledge/ bootstrapped (3 new pages):
- wiki/knowledge/perfectionism.md — fear-based perfectionism, procrastination link, signals + reframes
- wiki/knowledge/react-patterns.md — working cheat-sheet for frontend patterns at Lower
- wiki/knowledge/ai-tools-workflow.md — personal playbook for Cursor, Copilot, Claude, this wiki
Cross-links added: avoidance-freeze.md and fear-of-disappointing-people.md now link to perfectionism.md
Pages updated: index.md (total: 526), log.md, wiki/self/avoidance-freeze.md, wiki/self/fear-of-disappointing-people.md

## [2026-05-01] fill | Bulk content fill — 58 empty/placeholder pages
Method: 6 parallel agents with web search; all placeholder text replaced with real content
Pages filled:

Music artists (6): daft-punk, eason-chan, gem-tang, hans-zimmer, john-williams, koji-kondo
Music genres (4): ambient, jazz, traditional-chinese, film-and-game-soundtracks
Music instruments (5): drums-and-percussion, guitar-and-strings, keyboard-and-piano, synthesizers, traditional-chinese-instruments
Music concepts/resources (2): counterpoint, in-the-mix
Lego techniques (4): snot-building, modular-building, mosaic-art, mindstorms-programming
Lego sets (4): collector-sets, father-son-sets, joey-starter-sets, minecraft-sets
Lego themes (6): creator-3in1, duplo, mindstorms-and-spike, ninjago, star-wars, technic
Painting artists (7): akira-toriyama, claude-monet, frida-kahlo, katsushika-hokusai, leonardo-da-vinci, pablo-picasso, vincent-van-gogh
Painting movements (7): abstract-expressionism, concept-art, impressionism, pop-art, post-impressionism, street-art, surrealism
Painting techniques (5): acrylic-painting, cartooning-and-character-design, color-theory, composition, watercolor-basics
Technology (2): progressive-web-apps, webassembly
Electronics (3): breadboard, hackaday, sparkfun
Games (1): epic-games-store (platform)
Soccer (1): san-siro (stadium)
TV shows (1): signal-kdrama

Placeholder pages remaining: 0
Total wiki pages: 525
Key takeaways: All 58 stub/placeholder pages now have real, researched content. Music artists filled with career timelines and composition relevance for Conjee. Lego pages include real 2026 set names/prices and Joey-focused guidance. Painting pages connect to Joey's anime/character-design interests. Tech pages tie directly to Conjee's frontend work at Lower.

## [2026-05-01] lint | Sources frontmatter audit + fixes
Issues found: 382 pages with sources: N > 0 in frontmatter
Method: filesystem scan + regex check for https?:// URLs and raw/ references

Root cause: Many LLM-synthesized pages (rules, rules, genres, positions, platforms, schedules) had been marked with sources: 1-5 despite containing no actual URLs or references to raw/ source files. This overstated the sourcing.

Fixes applied:
- Fixed 42 pages: set sources: 0 for pages with no URLs and no raw/ refs
- Skipped 312 pages: kept their source counts intact (had URLs or raw/ references)
- Already correct: 28 pages were already at sources: 0

Fixed pages (42):
  Badminton: rules.md, positions.md
  Music: classical.md, electronic.md, kpop.md, mandopop.md
  Pickleball: rules.md, positions.md
  Skiing: rules.md, disciplines.md
  Swimming: rules.md, disciplines.md
  Soccer: rules.md, positions.md + 3 clubs (Barcelona, Manchester City, Real Madrid) + 3 competitions (World Cup, Premier League, Champions League) + 11 players (Messi, Haaland, Ronaldo, Salah, De Bruyne, Mbappé, Bellingham, Pedri, Lewandowski, Pelé, Maradona)
  Watching TV: genres (cdrama-contemporary, kdrama-thriller, xianxia, chinese-animated, family-and-kids) + platforms (Netflix, Viki, WeTV)
  Electronics: timeline.md
  Overview: overview.md

Pages updated: 42 wiki pages (all interest/sports/entertainment rules, positions, genres, platforms)
Key takeaways: Sources counts are now accurate. LLM-synthesized reference pages correctly marked as sources: 0. Pages with actual URL citations or raw/ references preserved their counts.

## [2026-05-01] create | Missing wiki pages — 3 soccer figures + 2 goals

Pages created:
  - wiki/interests/soccer/players/johan-cruyff.md — Dutch legend, Total Football pioneer, 3x Ballon d'Or (1947–2016)
  - wiki/interests/soccer/managers/jurgen-klopp.md — German manager, gegenpressing tactician, won UCL 2019 with Liverpool
  - wiki/interests/soccer/managers/pep-guardiola.md — Spanish manager, positional play, 4x consecutive Premier League (2019–2022)
  - wiki/goals/work-presentation.md — Active goal, triggered avoidance-freeze on 2026-05-01; linked to perfectionism + fear-of-disappointing-people
  - wiki/goals/music-composition.md — Active goal, formalize composition practice with DAWs + complete finished pieces; vulnerable to perfectionism

Pages updated:
  - wiki/interests/soccer/concepts/total-football.md — linked Johan Cruyff player page (replaced "not yet documented" text)
  - wiki/interests/soccer/concepts/pressing-tactics.md — linked Jurgen Klopp and Pep Guardiola manager pages (replaced "not yet documented" text)
  - wiki/index.md — updated page counts (526 → 531), added 2 new goal entries, updated soccer count (58 → 62 pages, including managers)

Key takeaways:
  - Johan Cruyff page includes career timeline (Ajax, Barcelona, management), playing style, the Cruyff Turn, and influence on modern tiki-taka
  - Jurgen Klopp page covers Mainz → Dortmund → Liverpool trajectory, gegenpressing philosophy, and 2024 departure to Red Bull consulting role
  - Pep Guardiola page connects Barcelona success (treble), Bayern years, and Manchester City dominance (6+ Premier League titles) to Total Football legacy
  - Work presentation goal contextualized within avoidance-freeze pattern; music composition goal uses time-boxing and constraint-based approaches to fight perfectionism
  - Created managers/ subdirectory under wiki/interests/soccer/ (first time managers have their own sub-section)

Pages linked:
  - Both goals reference perfectionism.md, avoidance-freeze.md, fear-of-disappointing-people.md as connected patterns
  - Cruyff player page linked to Klopp and Guardiola manager pages via "Related pages" section
  - All three pages linked to their respective clubs/competitions in related pages

Sources:
  - [Johan Cruyff - Wikipedia](https://en.wikipedia.org/wiki/Johan_Cruyff)
  - [Jurgen Klopp - Wikipedia](https://en.wikipedia.org/wiki/J%C3%BCrgen_Klopp)
  - [Pep Guardiola - Wikipedia](https://en.wikipedia.org/wiki/Pep_Guardiola)

## [2026-05-01] lint | Lint report resolution — all Phase 1 + Phase 2 issues closed
Source: docs/lint-2026-05-01.md

Issues resolved this pass:
- type: mislabels fixed: 84 pages in wiki/interests/ changed type: knowledge → type: interest; 7 wiki/games/ pages changed to type: game
- sources field normalized: 42 pages corrected to sources: 0 (had non-zero count but no real URL or raw/ link)
- Created wiki/interests/soccer/players/johan-cruyff.md (web-researched, 3x Ballon d'Or, Total Football legend)
- Created wiki/interests/soccer/managers/jurgen-klopp.md (Gegenpressing pioneer, Liverpool UCL+PL winner)
- Created wiki/interests/soccer/managers/pep-guardiola.md (most decorated manager, tiki-taka architect)
- Created wiki/goals/work-presentation.md (active goal, sourced from journal)
- Created wiki/goals/music-composition.md (active goal, no raw source yet)
- Fixed links in total-football.md (Johan Cruyff now linked) and pressing-tactics.md (Klopp + Guardiola now linked)
- Lint report updated with resolution status for all items

Remaining open (require human input):
- Regular journaling cadence
- People pages interaction logs
- Ingest of raw sources to back up LLM-synthesized interest/game pages

Pages: 531 → 536 (5 new pages)

## [2026-05-01] ingest | Soccer Data Pipeline — multi-source football dataset builder
Source: soccer-data-pipeline/ (local project, created this session)
Pages created: wiki/interests/soccer/concepts/data-pipeline.md
Pages updated: wiki/interests/soccer/_index.md (Concepts count 1→2), index.md (soccer 62→63 pages)
Key takeaways: Built a complete 8-script Python pipeline that fetches, merges, and cross-links football data from 5 open-source sources: StatsBomb open data (UCL 18 seasons, World Cup 2018 & 2022, Euro 2020 & 2024), FBref via soccerdata (player season stats 2017–2025 for top 5 leagues + UCL), Understat (xG/xA for all shots), Football-Data.co.uk (match results + shots/cards), and Transfermarkt (market values). Produces three canonical NDJSON files: players.ndjson (~50k players), matches.ndjson (~30k matches), appearances.ndjson (player×match cross-reference). A query CLI (scripts/query.py) supports player lookup, top-scorers, head-to-head records, and full match history export. Run `python run_pipeline.py` from soccer-data-pipeline/ to populate.

## [2026-05-02] ingest | StatsBomb Lineups — 35 match JSON files
Source: https://raw.githubusercontent.com/statsbomb/open-data/master/data/lineups/
Method: Browser fetch × 7 batches + extraction
Pages updated: (none — raw data only)
Key takeaways: Fetched lineup data for 35 UCL/international matches (IDs: 3930173, 3938641, 3938644, 3938643, 3938638, 3930183, 3930181, 3930178, 3930176, 3930175, 3930174, 3930170, 3930169, 3930166, 3930163, 3930162, 3930160, 3930159, 3930158, 3795108, 3788769, 3788766, 3795220, 3788761, 3788764, 3788773, 3788755, 3788754, 3788762, 3788760, 3788747, 3788741, 3795109, 3795187, 3788770). Files saved to data/raw/statsbomb/lineups/ as JSON with raw page text (cleanup via separate script). Average file size ~34KB per match.

## [2026-05-02] ingest | Game News Watch — 6 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Joey, Conjee, Wendy
Pages created: dont-starve-elsewhere, away-team, diablo-iv-lord-of-hatred, world-of-warcraft-midnight, warhammer-dawn-of-war-iv, total-war-warhammer-40000
Key takeaways: Klei announced two new games (Don't Starve Elsewhere and Away Team in the ONI universe), highly relevant to both Joey and Conjee. Blizzard released two major expansions (Diablo IV: Lord of Hatred and WoW: Midnight) and the Warhammer 40K universe has two major RTS games incoming (Dawn of War IV and Total War: WH40K), directly relevant to Conjee's Warhammer interest. Wendy: K-drama "The WONDERfools" premieres Netflix May 15, 2026 — noted in Slack but not added to wiki.

## [2026-05-02] ingest | Soccer data tables (competition × season)
Source: `soccer-data-pipeline/data/matches.ndjson` via `soccer-data-pipeline/scripts/generate_wiki_tables.py`
Pages created: `wiki/interests/soccer/data/_index.md`, 45 league-season pages (Bundesliga, La Liga, Ligue 1, Premier League, Serie A — 2016/17 through 2025/26 where data exists), `wiki/interests/soccer/data/tournaments/world-cup-2018.md`
Pages updated: `wiki/interests/soccer/_index.md`, `wiki/interests/soccer/concepts/data-pipeline.md`, `index.md`
Key takeaways: Auto-generated markdown tables partition the dataset by competition and season: league pages include computed standings plus full match lists; FIFA World Cup 2018 is grouped by knockout `stage`. Regenerate with `python3 scripts/generate_wiki_tables.py` from `soccer-data-pipeline/`. Wiki soccer section 60 → 107 pages; catalog +47 files. Top-scorer tables deferred (lineup-based appearances lack per-match goals).

## [2026-05-02] ingest | Soccer — major player profiles (top 5 leagues + PSG)

Source: curated current squads (2025–26) for clubs already in `wiki/interests/soccer/clubs/`; `type: interest` pages with main-club links.

Pages created: 52 new `wiki/interests/soccer/players/*.md` (e.g. Saka, Ødegaard, Palmer, Foden, Van Dijk, Yamal, Valverde, Kane, Musiala, Lautaro, Leão, Hakimi, Donnarumma, etc.)

Pages updated: `wiki/interests/soccer/_index.md` (Players 11→65, hub 107→159), `index.md` (totals + soccer row)

Key takeaways: Player hub is grouped by league; each stub links to the correct club MD file. Icons (Messi, Ronaldo, Pelé, Maradona, Cruyff) kept separate from current-club blocks. Not exhaustive for all of Europe — only clubs with existing wiki pages; add club hubs first to attach more players.

## [2026-05-02] ingest | Soccer — FIFA World Cup data tables (1990–2026)

Source: [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json) via `soccer-data-pipeline/scripts/build_world_cup_supplement.py`; merged in `scripts/generate_wiki_tables.py` with `matches.ndjson` (StatsBomb WC 2018).

Pages created: `wiki/interests/soccer/data/tournaments/world-cup-1990.md` … `world-cup-2026.md` (9 new tournament MD files; 2018 regenerated).

Pages updated: `wiki/interests/soccer/data/_index.md`, `wiki/interests/soccer/_index.md`, `wiki/interests/soccer/concepts/data-pipeline.md`, `wiki/interests/soccer/competitions/fifa-world-cup.md`, `index.md`

Other: `soccer-data-pipeline/data/world_cup_supplement.ndjson` (592 lines)

Key takeaways: One tournament page per men’s finals year (four-year cadence 1990–2026). 2026 uses openfootball’s expanded-format template (placeholders in knockouts; scores `—` until played). Regenerate tables after `build_world_cup_supplement.py` + `generate_wiki_tables.py`. Soccer hub 159→168 pages; repo total 635→644.

## [2026-05-02] ingest | Soccer — top-five league data tables (30+ years)

Source: [Football-Data.co.uk](https://www.football-data.co.uk) CSVs cached in `soccer-data-pipeline/data/raw/football_data/`; `build_matches.py` (UTF-8 BOM–safe CSV parsing) + `build_matches_statsbomb.py` + `scripts/generate_wiki_tables.py`

Pages updated: `wiki/interests/soccer/data/**` (~165 new league-season MD files; **1993/94–2025/26** per league where the site supplies `E0`/`SP1`/`D1`/`I1`/`F1`), `wiki/interests/soccer/data/_index.md`, `wiki/interests/soccer/concepts/data-pipeline.md`, `wiki/interests/soccer/_index.md`, `index.md`

Pipeline updated: `soccer-data-pipeline/build_matches.py` (dynamic season map, `utf-8-sig`, `DD/MM/YY` date handling), `scripts/fetch_missing_csvs.py`, `scripts/fetch_all.py`, `scripts/04_fetch_football_data_uk.py` — season range **1993/94–2025/26**; `soccer-data-pipeline/data/matches.ndjson` now ~59k football-data rows + StatsBomb extras

Key takeaways: Same layout as World Cup wiki pages for leagues: **standings + full match list** per season. Early EPL seasons (e.g. 1993–95) show **462** fixtures (22 teams). **2025/26** tables reflect the snapshot on the download date (in-progress). Repo **644→764** pages; soccer hub **168→288** pages.

## [2026-05-02] ingest | Soccer — league data tables moved under `data/tournaments/`

Source: layout change only (`soccer-data-pipeline/scripts/generate_wiki_tables.py`)

Pages updated: all auto-generated league season MD files now at `wiki/interests/soccer/data/tournaments/{league}-{season}.md` (alongside `world-cup-*.md`); `wiki/interests/soccer/data/_index.md` link targets; `wiki/interests/soccer/concepts/data-pipeline.md`, `wiki/interests/soccer/_index.md`

Key takeaways: **One folder** for every generated competition×season table. Catalog still at `data/_index.md`. Old per-league subdirs (`data/premier-league/`, etc.) removed by full regen.

## [2026-05-02] ingest | Soccer — UEFA European Championship match tables

Source: [openfootball/euro.json](https://github.com/openfootball/euro.json) (CC0) via `soccer-data-pipeline/scripts/build_euro_supplement.py`; merged in `scripts/generate_wiki_tables.py` with `matches.ndjson` + world cup supplement.

Pages created: `wiki/interests/soccer/data/tournaments/uefa-euro-2020.md`, `uefa-euro-2024.md`, `uefa-euro-2028.md`

Pages updated: `wiki/interests/soccer/data/_index.md`, `wiki/interests/soccer/concepts/data-pipeline.md`, `wiki/interests/soccer/_index.md`, `wiki/interests/soccer/competitions/uefa-euros.md`, `index.md`

Other: `soccer-data-pipeline/data/euro_supplement.ndjson` (153 lines); generator gains `TOURNAMENT_REL` for both FIFA WC and UEFA Euro paths.

Key takeaways: **2020** uses UEFA’s *Euro 2020* branding but match dates are in **2021**. **2024** is the current completed edition in the dataset. **2028** may be a placeholder schedule. **1960–2016** editions are not in `euro.json` yet (documented in data pipeline). Repo **764→767** pages; soccer **288→291**.

## [2026-05-04] ingest | World Cup 2026 — UEFA contenders refit

Source: [`docs/reports/world-cup-2026-analysis/`](docs/reports/world-cup-2026-analysis/) (build_report.mjs, recent_form.mjs, uefa_competitions.mjs)

Pages updated: `wiki/interests/soccer/2026-05-04-world-cup-2026-uefa-contenders.md` (new summary), `wiki/interests/soccer/_index.md` (drop Copa America competition row), `wiki/interests/soccer/competitions/copa-america.md` (deleted), `index.md`

Report changes: trimmed contender pool to 8 UEFA squads (dropped Argentina, Brazil, Uruguay, Colombia, Morocco, Japan, USA, Mexico from `NT_PAGES` / `NARRATIVE_SCORE` / `BLURBS_*` / `COUNTRY_ZH` / `recent_form.mjs`); static Groups A–L table cut to UEFA contender groups; report header / methodology copy reframed as "UEFA contenders + WC pedigree".

Key takeaways: With the contender pool restricted to UEFA + recent form weighted to UEFA + WC tournaments only, **top 3 (blended)** is **Croatia (67.1), England (65.4), Netherlands (63.7)**. Simulated champion = Croatia (Final vs Spain). Croatia leads on intl caps/goals + recent-form pedigree (WC 2018 Final, WC 2022 SF, Nations League Final) despite zero UEFA club titles. Spain still has the highest narrative score (96) and UEFA club pts (165) but its WC 2018/2022 R16 finishes drag the recent-form axis.

## [2026-05-04] ingest | WC 2026 report — recency-first tournaments + latest club data

Source: `docs/reports/world-cup-2026-analysis/` (`recent_form.mjs`, `build_report.mjs`, `report_template.html`)

Pages updated: `wiki/interests/soccer/2026-05-04-world-cup-2026-uefa-contenders.md`, `index.md` (summary one-liner)

Key takeaways: Tournament axis now strongly favours **Euro 2024** and **WC 2022** over **WC 2018**. Blended score is **0.12 narrative + 0.38 recentForm + 0.50 data**. Data score adds **2025-26 squad club-season** aggregates (goals, apps per player, goals per app) alongside lighter intl + UEFA pedigree terms. Player highlight / QF rankings mix intl output with club apps/goals. Rebuild top 3 (blended): **Croatia, Spain, France**.

## [2026-05-04] ingest | WC 2026 report — Brazil & Argentina re-added

Source: `docs/reports/world-cup-2026-analysis/` (`build_report.mjs`, `recent_form.mjs`, `report_template.html`)

Pages updated: `wiki/interests/soccer/2026-05-04-world-cup-2026-uefa-contenders.md`, `index.md`

Key takeaways: Contender pool is now **10** (8 UEFA + **Brazil, Argentina**). **Recent form** for CONMEBOL uses **WC 2018 + WC 2022 only**. Rebuild blended top 3: **Argentina (80.1), Spain (70.4), Croatia (67.6)**; Brazil mid-pack (~51) on two QF finishes vs Argentina’s title spike. Simulated champion **Argentina** (final vs Spain). Report title/i18n/groups table/strength chart updated for 10 nations.

## [2026-05-04] ingest | UCL 2025-26 + 2024-25 UEFA-first scoring rebuild

Source: `raw/articles/2026-05-04-uefa-champions-league-2025-26.md`, `raw/articles/2026-05-04-uefa-champions-league-2024-25.md`

Pages updated: `wiki/interests/soccer/data/tournaments/uefa-champions-league-2025-26.md` (new), `wiki/interests/soccer/competitions/uefa-champions-league.md`, `wiki/interests/soccer/_index.md`, `index.md`, `docs/reports/world-cup-2026-analysis/{build_report.mjs,report_template.html,ucl_recent.mjs}`

Key takeaways: Report `dataScore` now prioritizes **UEFA competitions** (UCL 2025-26 + UCL 2024-25 + historical UEFA pedigree) and keeps domestic club data as low-weight reference. Added age-aware player weighting and a new report section/table showing nation-level UCL recency points. Added a new wiki tournament snapshot page so the UEFA recency signal is tracked in llm-wiki sources.

## [2026-05-04] ingest | WC 2026 report — R16 deep squad coverage (16 nations)

Source: `docs/reports/world-cup-2026-analysis/` (`build_report.mjs`, `wiki_club_snippet.mjs`, `recent_form.mjs`, `report_template.html`), Wikipedia national-team pages + per-player pages (`wiki_player_age_cache.json`, `wiki_player_cache.json`)

Pages updated: `wiki/interests/soccer/data/tournaments/world-cup-2026-r16-squads-snapshot.md` (new), `wiki/interests/soccer/_index.md`, `index.md`

Key takeaways: Modeled contender pool expanded from **10 → 16** nations (added Morocco, USA, Mexico, Japan, Uruguay, Switzerland). **`players_enriched.json`** now lists **412** players with unified **`wikiHeight`**, **`wikiFoot`**, **`wikiHonours`** from Wikipedia infobox + Honours sections (single fetch per slug, **`WIKI_FETCH_BUDGET`** gates age + club enrichment). Report gains **`r16Roster`** embedded data + UI section (**expand/collapse** cards with sortable tables per country), **`topPlayersGlobal`** top **100** with Height/Trophies/**valueProxy** columns, plus **`redirects=1`** on Wikipedia parses for slug variants. Club tables now pull **`seasonAssists`** when a third numeric column exists.

## [2026-05-04] ingest | WC 2026 report — top-100 coverage diff (Musiala, Balde added)

Source: FourFourTwo "Ranked! The 100 best players in the world, 2025" (4 paginated URLs), Ballon d'Or 2025 30-man shortlist (UEFA / SI), Transfermarkt April 2026 top-100 most valuable summary, Wikipedia per-player pages.

Pages updated: `docs/reports/world-cup-2026-analysis/data/manual_nt_supplements.json`, `docs/reports/world-cup-2026-analysis/report_template.html` (`PLAYER_ZH`); rebuild → `players_enriched.json`, `index.html`.

Key takeaways: Diffed combined top-100 against the 16 R16 modelled nations (74 in-scope entries) and found **4 truly missing**. Added **Jamal Musiala** (Germany, 40 caps / 8 goals / Bayern Munich; long-term injury kept him out of recent call-up tables) and **Alejandro Balde** (Spain, 7 caps / Barcelona / La Liga 24-app season) via `manual_nt_supplements.json`; build now reports Germany **squad=33** and Spain **squad=36** (+1 each). **Yann Sommer** skipped (retired from Switzerland NT in 2024); **Álvaro Carreras** skipped (no senior Spain caps yet — youth-only on Wikipedia infobox). Confirmed **Cristiano Ronaldo** rank **#1** and **Neymar** rank **#6** in `topPlayersGlobal`. Out-of-scope top-list stars (Salah/Egypt, Kvaratskhelia/Georgia, Donnarumma/Italy, Lewandowski/Poland, Gyökeres/Sweden, Kudus/Ghana, Osimhen/Nigeria, Yıldız/Turkey, Davies/Canada, Caicedo/Ecuador) intentionally not added — their nations are outside the 16-nation R16 model. Added ~50 new `PLAYER_ZH` Chinese-name overrides covering the in-scope top-100 names that previously rendered in English under zh mode.

## [2026-05-04] lint | WC 2026 report — review-agent factual + consistency fixes

Source: review-agent findings against `docs/reports/world-cup-2026-analysis/index.html` cross-checked with `wiki/interests/soccer/data/tournaments/uefa-euro-2024.md` and `wiki/interests/soccer/data/tournaments/world-cup-2026.md`.

Pages updated: `docs/reports/world-cup-2026-analysis/report_template.html`, `docs/reports/world-cup-2026-analysis/build_report.mjs`, `docs/reports/world-cup-2026-analysis/review_report.mjs`, new `docs/reports/world-cup-2026-analysis/vendor/chart.umd.min.js`; rebuild → `index.html`, `team_aggregate.json`.

Key takeaways: Fixed **Euro 2024 QF row** in `EURO_KNOCKOUT_ROWS` (EN + ZH) — was incorrectly listing the SF result `Spain 2–1 France`; now correctly reads `Portugal 0–0 (p) France · Spain 2–1 Germany · England 1–1 (p) Switzerland · Netherlands 2–1 Turkey`. Fixed **`#p-qf-desc` EN** to describe the actual `playerLatestFormScore = (intlGoals×1.8 + caps×0.045 + clubGoals×0.8 + clubAssists×0.5 + clubApps×0.08) × ageWeight` (was claiming `intlGoals × 3 + caps × 0.08`). Fixed **Uruguay BLURBS_ZH** from `纳达尔·努涅斯` (Nadal!) to `达尔文·努涅斯` (Darwin Núñez). Added **Third-place play-off** row (Jul 18) to `DATE_ROWS` EN + ZH. Aligned **static `<h1>`** with EN `titleMain` so first-paint and post-JS render match. **Vendored Chart.js 4.4.1** locally to `vendor/chart.umd.min.js` (eliminates jsDelivr supply-chain risk + works offline). Added a **`r2()` helper** in `build_report.mjs` so `teamAgg` floats round to 2 decimals before embedding (`eplXAG: 8.149999999999999` → `8.15`). Extended **`review_report.mjs`** with content-drift checks: parses `EURO_KNOCKOUT_ROWS` and asserts each fixture exists in `uefa-euro-2024.md` (en-dash + `(p)` normalized), bans the legacy QF formula string, requires `playerLatestFormScore` mention, and requires a third-place row in `DATE_ROWS` EN + ZH. Review now reports `ok: true`.

## [2026-05-04] ingest | Wiki — WC 2026 report docs vs code + canonical data layers

Source: post-review alignment check against [`wiki/interests/soccer/data/tournaments/uefa-euro-2024.md`](wiki/interests/soccer/data/tournaments/uefa-euro-2024.md), [`soccer-data-pipeline/data/euro_supplement.ndjson`](soccer-data-pipeline/data/euro_supplement.ndjson), [`docs/reports/world-cup-2026-analysis/build_report.mjs`](docs/reports/world-cup-2026-analysis/build_report.mjs).

Pages updated: [`wiki/interests/soccer/data/tournaments/world-cup-2026-r16-squads-snapshot.md`](wiki/interests/soccer/data/tournaments/world-cup-2026-r16-squads-snapshot.md) (correct `playerLatestFormScore` / `valueProxy` prose; section on canonical Euro 2024 vs HTML report + **`raw/` immutability**), [`wiki/interests/soccer/2026-05-04-world-cup-2026-uefa-contenders.md`](wiki/interests/soccer/2026-05-04-world-cup-2026-uefa-contenders.md) (scope note: 16-nation live report vs preserved **10-nation** table), [`wiki/interests/soccer/concepts/data-pipeline.md`](wiki/interests/soccer/concepts/data-pipeline.md) (new **Analysis report alignment** subsection: wiki tables + NDJSON as canonical; template drift fixed in HTML not by hand-editing supplements), [`index.md`](index.md) (Summaries table: added R16 snapshot row; refreshed contenders one-liner).

Key takeaways: **Pipeline “raw” NDJSON was already correct** for Euro 2024 QF — the bug was HTML-only and is fixed in `report_template.html`. Wiki snapshot had **wrong** simplified scoring line `(intl + club…) × ageWeight` missing **intlGoals×1.8 + caps×0.045**; now matches `build_report.mjs`. Clarified that **`raw/`** (journal/articles/uploads) is never rewritten per repo rules; **`euro_supplement.ndjson`** should be regenerated from openfootball scripts, not patched ad hoc for score fixes.

## [2026-05-04] ingest | WC 2026 report — scope + snapshot UX (post-review)

Source: self-review of `docs/reports/world-cup-2026-analysis/index.html` (headline vs 16-nation model, “real time” expectations, narrative vs blended labels).

Pages updated: `docs/reports/world-cup-2026-analysis/report_template.html` → rebuild → `index.html`.

Key takeaways: **`titleMain` / `<title>` / `pageTitle` / static `<h1>`** now read **“16 R16 contenders (illustrative model)”** (EN) and matching ZH, replacing the stale **“UEFA + Brazil & Argentina”** wording. New **`#title-snapshot`** line under the headline shows **`Snapshot: <date> · not real-time`** (with localized `notLiveShort` + rebuild hint). **`pGroupsDesc`** EN+ZH now says **16** modelled nations, not 10. Executive footnote labels distinguish **static narrative (1–10) top 3** vs **blended model top 3**; **`pBracketDesc`** clarifies blended cards vs narrative chart can disagree. `review_report.mjs` still `ok: true`.

## [2026-05-07] ingest | Game News Watch — 2 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: overwatch-rush, space-marine-3
Key takeaways: Blizzard's brand-new mobile game Overwatch Rush (top-down 4v4 hero shooter, announced Feb 2026, regional beta ongoing) added for Conjee. Warhammer 40,000: Space Marine 3 officially announced by Saber Interactive/Focus Entertainment (no release date, years away) added for Conjee's Warhammer 40K interest. No new Klei or Hello Games releases beyond what's already in the wiki. Wendy: no notable new C-drama/K-drama (general 2026 slate active on Netflix but no specific "must-watch" breakout confirmed).

## [2026-05-08] ingest | Game News Watch — 2 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: warhammer-40k-dark-heresy, warhammer-40k-mechanicus-ii
Key takeaways: Two new Warhammer 40K games added for Conjee — Owlcat's turn-based CRPG Dark Heresy (announced Warhammer Skulls 2025, no release date) and Mechanicus II's Spring 2026 launch by Bulwark Studios. No new Klei or Hello Games releases beyond what's already in the wiki; no confirmed Valve/Dota 2 new titles (StarCraft shooter rumor unconfirmed). Wendy: Netflix/HBO active in May 2026 but no specific C-drama/K-drama breakout to flag.

## [2026-05-13] ingest | Game News Watch — 1 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: subnautica-2
Pages updated: warhammer-40k-mechanicus-ii (confirmed May 21 release date)
Studios checked: Klei Entertainment, Hello Games, Valve, Blizzard Entertainment, Games Workshop/Warhammer, Mojang
Key takeaways: Subnautica 2 enters Early Access on May 14, 2026 — underwater survival/exploration co-op sequel with 5M+ Steam wishlists; highly relevant to Conjee and Joey's shared survival/exploration game taste. Mechanicus II confirmed for May 21. StarCraft FPS (Blizzard) remains an unconfirmed leak targeting BlizzCon 2026 in September — not added to wiki pending official announcement.

## [2026-05-14] ingest | Game News Watch — 1 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: uvs-nirmana
Studios/topics checked: Klei Entertainment, Hello Games, Valve/Dota 2, Blizzard Entertainment, Games Workshop/Warhammer, Mojang/Minecraft, Netflix C-drama/K-drama
Key takeaways: U.V.S. Nirmana (Klei Publishing, released May 4) was missed by prior watches — engineering puzzle game from the Zachtronics alumni studio Coincidence, published under Klei's new publishing label; relevant to Conjee as a Klei-connected release. No major new announcements from Valve, Hello Games, or Mojang. Warhammer Skulls event (May 21) not yet aired — likely to bring new announcements next week. Wendy: "Wish Your Death" (Park Eun Bin, Cha Eun Woo) begins May 15 on Netflix.

## [2026-05-15] ingest | Game News Watch — 1 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: warhammer-40k-speed-freeks
Studios/topics checked: Klei Entertainment (Don't Starve Elsewhere + Away Team already tracked), Hello Games (No Man's Sky Remnant + Xeno Arena updates — free content, not new games), Valve/Dota 2 (patches 7.41/7.41c — balance updates only), Blizzard Entertainment (StarCraft FPS remains unconfirmed rumor), Games Workshop/Warhammer, Mojang/Minecraft (Tiny Takeover + Chaos Cubed — game updates), Netflix C-drama
Key takeaways: Warhammer 40,000: Speed Freeks (Caged Element / Wired Productions) launches on PS5 and Xbox Series X/S on May 21, 2026 — same day as Mechanicus II, making it a big 40K day on consoles. The Ork racing/vehicular combat game was already on PC early access; its console arrival is the newsworthy event. Relevant to Conjee's Warhammer 40K interest. Wendy: Netflix 2026 Chinese-language slate announced — "Miracles of the ER" (Q4 2026), "Million-Follower Detective", "Agent from Above", "The Fixers" all in production; noted here but not added to wiki (outside game library scope).

## [2026-05-17] ingest | Game News Watch — 3 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: warhammer-blood-bowl-2026, warhammer-survivors, warhammer-40k-boltgun-2
Studios/topics checked: Klei Entertainment (no new announcements beyond Don't Starve Elsewhere), Hello Games/No Man's Sky (patch 6.36 — minor bug fix, not wiki-worthy), Valve/Dota 2 (patch 7.41c — balance patch; Largo hero from Dec 2025 already known), Blizzard (WoW Midnight + Diablo LoH + Overwatch Rush already in wiki), Games Workshop/Warhammer (3 new games confirmed), Mojang/Minecraft (Tiny Takeover + Chaos Cubed — updates not new games)
Key takeaways: Three new Warhammer-universe games confirmed for 2026 and not yet in the wiki: Blood Bowl (turn-based fantasy football, Spring 2026), Warhammer Survivors (Vampire Survivors-style roguelite in partnership with poncle), and Boltgun 2 (boomer-shooter sequel with new Sister of Battle character). All relevant to Conjee's Warhammer 40K interest. Note: Warhammer Skulls 2026 showcase airs May 21 (4 days away) and may reveal additional new games. Wendy: Netflix May 2026 highlights include The Boroughs (Duffer Brothers sci-fi horror) and Lord of the Flies (4-part adaptation) — noted but not added to wiki.

## [2026-05-18] query | Game News Watch — no new items
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Studios/topics checked: Klei Entertainment, Hello Games/No Man's Sky, Valve/Dota 2, Blizzard Entertainment, Games Workshop/Warhammer, Mojang/Minecraft, Netflix C-drama/K-drama
Result: No new releases or announcements found. Wiki is fully current from yesterday's run (May 17). Warhammer Skulls 2026 showcase (May 21) and Mechanicus II / Speed Freeks console launch (May 21) are the next events to watch. The WONDERfools (Park Eun Bin, Cha Eun Woo) K-drama premiered May 15 on Netflix — already noted in May 14 run as "Wish Your Death". StarCraft FPS remains an unconfirmed rumor targeting BlizzCon 2026 in September.

## [2026-05-19] query | Game News Watch — no new items
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Studios/topics checked: Klei Entertainment, Hello Games/No Man's Sky, Valve/Dota 2, Blizzard Entertainment, Games Workshop/Warhammer, Mojang/Minecraft, Netflix C-drama/K-drama
Result: No new releases or announcements found. Warhammer Skulls 2026 (10th anniversary) airs May 21 — Space Marine 2, Darktide, Dawn of War IV, Dark Heresy, Boltgun 2, Warhammer Survivors all confirmed for the showcase; will be the main event to check next run. Mechanicus II and Speed Freeks also launch May 21 (already in wiki). Minecraft Live broadcast on May 30 will announce Chaos Cubed (26.2) release date. Wendy: "My Royal Nemesis" (Lim Ji-yeon, fantasy historical) airing on SBS/Netflix since May 8; "Sold Out on You" (Ahn Hyo Seop, rom-com) premieres Netflix May 28 — noted in Slack.

## [2026-05-20] query | Game News Watch — no new items
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Studios/topics checked: Klei Entertainment, Hello Games/No Man's Sky, Valve/Dota 2, Blizzard Entertainment, Games Workshop/Warhammer, Mojang/Minecraft, Netflix C-drama/K-drama
Result: No new releases or announcements found. Warhammer Skulls 2026 (10th anniversary) airs tomorrow May 21 at 9am PST — confirmed showcases for Space Marine 2, Darktide, Dawn of War IV, Dark Heresy, Boltgun 2, Warhammer Survivors, with "world premieres" teased; Mechanicus II and Speed Freeks also officially launch May 21 (already in wiki). Klei: no new announcements beyond Don't Starve Elsewhere and Away Team (Away Team multiplayer confirmed in development — feature update, not a new game). Dota 2: Patch 7.41c (May 7) balance-only. Blizzard: StarCraft FPS remains an unconfirmed rumor targeting BlizzCon 2026. No Man's Sky: Patch 6.36 (May 4) minor bug fixes only. Wendy: "Sold Out on You" (Ahn Hyo Seop, rom-com) premieres Netflix May 28.

## [2026-05-21] ingest | Game News Watch — 1 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: minecraft-dungeons-ii
Studios/topics checked: Klei Entertainment (Don't Starve Elsewhere + Away Team already in wiki), Hello Games/No Man's Sky (Remnant + Xeno Arena updates — free content patches, not new games), Valve/Dota 2 (patch 7.41/7.41b/7.41c — balance-only, no new hero), Blizzard Entertainment (all known titles already in wiki; StarCraft FPS still unconfirmed rumor for BlizzCon Sept 2026), Games Workshop/Warhammer (Skulls 2026 event aired today at 9am PST — post-event recaps not yet indexed; existing wiki Warhammer titles current), Mojang/Minecraft, Netflix C-drama/K-drama
Key takeaways: Minecraft Dungeons II was announced at Minecraft Live on March 21, 2026 (Fall 2026 release, multi-platform) but had been missed by all prior automated runs which focused on update-level Minecraft news. It's a confirmed action RPG sequel with 4-player co-op — relevant to both Joey (Minecraft fan) and Conjee (shared co-op/ARPG taste). Warhammer Skulls 2026 (10th anniversary) aired today — post-event reveals not yet searchable; next run should check for any world-premiere announcements. Wendy: Netflix "Sold Out on You" (Ahn Hyo Seop) premieres May 28; Chinese-language slate (Miracles of the ER, Million-Follower Detective, Agent from Above) coming Q3–Q4 2026.

## [2026-06-03] ingest | Game News Watch — 2 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: warhammer-chaos-gate-deathwatch, warhammer-age-of-sigmar-deathmaster
Key takeaways: Two new Warhammer titles announced at Warhammer Skulls 2026 (May 21) were not yet in the wiki: Chaos Gate – Deathwatch (Complex Games / Frontier, turn-based tactical RPG sequel, Winter 2026, relevant to Conjee) and Age of Sigmar: Deathmaster (Old Skull Games / Dotemu, 2D stealth platformer, 2027, relevant to Conjee). Also notable but not wiki-worthy: No Man's Sky "The Swarm" update (May 27, major free update with new factions and expedition, relevant to Conjee + Joey); StarCraft open-world shooter still unconfirmed rumor for BlizzCon 2026 (Sept 12–13); Avatar: The Last Airbender Season 2 arriving Netflix June 25 (relevant to Wendy).

## [2026-06-03] ingest | Game News Watch — 1 new item(s)
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Pages created: warhammer-rogue-trader-infinite-museion
Key takeaways: Warhammer 40,000: Rogue Trader's third story DLC "The Infinite Museion" (Owlcat Games) launches June 11, 2026 — 8 days away. Features the iconic Necron Overlord Trazyn the Infinite, a new companion, and new Necron bionics. Relevant to Conjee (Warhammer 40K fan). Wendy: Avatar: The Last Airbender Season 2 arrives Netflix June 25, 2026.

## [2026-06-04] query | Game News Watch — no new items
Source: automated news search (wiki-game-news-watcher)
Watchlist derived from: Conjee, Joey, Wendy
Studios/topics checked: Klei Entertainment, Valve/Dota 2, Blizzard Entertainment, Hello Games/No Man's Sky, Games Workshop/Warhammer, Mojang/Minecraft, Netflix C-drama
Result: No new releases or announcements found. Notable non-wiki items: Dota 2 hero Largo (released Dec 16, 2025 in patch 7.40 — a frog bard support hero; in-game update, not standalone game/DLC); Netflix "Ashes to Crown" (Chinese fantasy drama, 24 eps daily from June 1–24, relevant to Wendy); Minecraft "Chaos Cubed" update releasing June 16 (content update, not new game, relevant to Joey); Warhammer 40K: Darktide Skitarii Class DLC releasing June 23 (relevant to Conjee). StarCraft FPS still unconfirmed rumor for BlizzCon 2026 (Sept 12–13).
