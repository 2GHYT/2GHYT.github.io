# Music credits — six themes, five user-directed YouTube recordings

As of **Round 3** the score is five recordings supplied by the site owner from YouTube and edited here into loop-ready MP3 excerpts. They are shipped as local files in this folder (128 kbps CBR, 44.1 kHz stereo; ≈ −18.0 LUFS integrated; 2 s fade-in, 2.5 s fade-out; 90–120 s excerpts) and started by the first touch, click or key on the globe entry — there is no separate "enter" gate and no mute switch. Direct links open with a one-tap nudge if the browser blocks sound. Nothing is synthesised and no YouTube iframe is embedded.

> **Rights caveat — read before reusing anything.** These recordings were **provided by the site owner for this portfolio and are used at the owner's direction**. They are **not** open-licence assets from Wikimedia Commons, the Internet Archive or elsewhere, and the licence field in `tracks.js` deliberately does **not** say CC. All rights remain with the respective creators/uploaders. Anyone redistributing or reusing this site must verify reuse and re-distribution permission with the rights holder. The `No Copyright` wording in the UK video's YouTube title is the uploader's own claim; no licence deed or terms were verified, so it is not treated as an open licence here.

| Theme | File | Track | Channel / uploader | Rights status | Source |
| --- | --- | --- | --- | --- | --- |
| `moon`, `burundi` | `iwacu.mp3` | **Iwacu** | Poyo Niko | Used from YouTube by owner direction — not an open licence | [YouTube fJXvN0RL7qw](https://www.youtube.com/watch?v=fJXvN0RL7qw) |
| `india` | `india-classical.mp3` | **No Lyric No Noise Just Peace — Indian Classical Instrumental Fusion, Part 28** | Divine Rhythms Ai3 | Used from YouTube by owner direction — not an open licence | [YouTube CnVKrQdCzNc](https://www.youtube.com/watch?v=CnVKrQdCzNc) |
| `dubai` | `uae-oud.mp3` | **United Arab Emirates — Oud (Traditional Music) \| Traditional Music of the UAE (Country#92)** | Vagrant Verse Licensing | Used from YouTube by owner direction — not an open licence | [YouTube gvrbMN6aifM](https://www.youtube.com/watch?v=gvrbMN6aifM) |
| `ethiopia` | `ethiopia-beset.mp3` | **Best of Beset Ethiopian classical music** | Derash Commission Agent | Used from YouTube by owner direction — not an open licence | [YouTube CaBHVdhZ9ng](https://www.youtube.com/watch?v=CaBHVdhZ9ng) |
| `london` | `uk-countryside.mp3` | **British Countryside \| Traditional UK Folk Instrumental Music for Relaxing \| No Copyright** | NOAVRATONE | Used from YouTube by owner direction — not an open licence (title's "No Copyright" claim unverified) | [YouTube 9ZKb3DyOICI](https://www.youtube.com/watch?v=9ZKb3DyOICI) |

## Active tracks (Round 3)

All five were downloaded with `yt-dlp` as best audio (AAC ~129 kbps, 44.1 kHz stereo M4A), measured with FFmpeg `ebur128` over the full source and then cut, faded, loudness-normalised and encoded to MP3. Timestamps below are seconds in the **source YouTube video**. The full measurement trail is in `.local/round3-media/` (not deployed).

### `iwacu.mp3` — moon (entry) + burundi themes

- **Source:** [Burundi traditional instrumental "Iwacu"](https://www.youtube.com/watch?v=fJXvN0RL7qw) — channel **Poyo Niko**, uploaded 31 Aug 2020, length 4:02 (242 s; measured 241.58 s). Description: "Burundi traditional dancing beat."
- **Rights:** Provided by the site owner for this portfolio; used at the owner's direction. **Not an open licence** — © Poyo Niko; verify reuse/re-distribution permission before redistributing.
- **Excerpt used:** **12.0–132.0 s** (120.0 s of 241.6 s). The first ~8 s is a quieter build-up and the last ~12 s is a fade-out; 12–132 s sits in the steady body. Ten-second short-term loudness stays within −13.4 to −12.8 LUFS, loudness range ≈ 1.0 LU, no momentary spike > 6 dB above the mean, and the 1–5 s head/tail sit +0.07 / +0.30 dB from the window mean. Chosen as the strongest representative section and used for both the entry (moon) theme and the Burundi theme.
- **Edit:** 2.0 s fade-in, 2.5 s fade-out; two-pass `loudnorm` to −18.0 LUFS (linear, TP −1.0 dBTP); +0.40 dB post-MP3 calibration because 128 kbps encoding lowers measured integrated loudness; MP3 128 kbps CBR joint stereo, 44.1 kHz, stereo, ID3 tags. Source true peak was +0.40 dBFS (hot master), so the −5.2 dB gain brings it safely under 0.
- **Final measured:** **−18.04 LUFS** integrated, LRA 1.2 LU, true peak **−3.92 dBFS**; duration 120.03 s; 1,921,473 bytes.
- **Engine note:** `moon` and `burundi` both point at `iwacu.mp3`; the music engine may alias them to one player/track.

### `india-classical.mp3` — india theme

- **Source:** [No Lyric No Noise Just Peace | Indian Classical Instrumental Fusion Part 28 | Relaxing Music 2026](https://www.youtube.com/watch?v=CnVKrQdCzNc) — channel **Divine Rhythms Ai3**, uploaded 14 Mar 2026, length 5:16 (316 s; measured 315.81 s). The uploader describes a fusion of sitar, tabla, violin and bansuri with modern beats; the "Ai3" channel name and 2026 upload date suggest an AI-assisted production — treat it as a modern instrumental fusion piece, not an archival classical recording.
- **Rights:** Provided by the site owner for this portfolio; used at the owner's direction. **Not an open licence** — © Divine Rhythms Ai3; verify reuse/re-distribution permission before redistributing.
- **Excerpt used:** **110.0–210.0 s** (100.0 s of 315.8 s). The track has an abrupt drop/gap at ≈ 222 s and a louder 260–280 s section; 110–210 s avoids both. Ten-second short-term loudness sits between −15.3 and −12.6 LUFS, LRA ≈ 3.3 LU, head −0.66 dB / tail +0.09 dB vs the window mean, and there are no > 6 dB momentary spikes.
- **Edit:** 2.0 s fade-in, 2.5 s fade-out; two-pass `loudnorm` to −18.0 LUFS (linear, TP −1.0 dBTP); +0.40 dB post-MP3 calibration; MP3 128 kbps CBR joint stereo, 44.1 kHz, stereo, ID3 tags.
- **Final measured:** **−18.03 LUFS** integrated, LRA 3.3 LU, true peak **−6.11 dBFS**; duration 100.05 s; 1,601,813 bytes.

### `uae-oud.mp3` — dubai theme

- **Source:** [United Arab Emirates — Oud (Traditional Music) | Traditional Music of the UAE (Country#92)](https://www.youtube.com/watch?v=gvrbMN6aifM) — channel **Vagrant Verse Licensing**, uploaded 2 Mar 2026, length 3:28 (208 s; measured 208.05 s). The uploader states that its music is original, "inspired by the authentic musical traditions of the world", scored for oud with darbuka and frame drum. It is therefore an **original composition in an Emirati-inspired style**, not a field recording or archival UAE folk recording.
- **Rights:** Provided by the site owner for this portfolio; used at the owner's direction. **Not an open licence** — © Vagrant Verse Licensing; verify reuse/re-distribution permission before redistributing.
- **Excerpt used:** **12.0–132.0 s** (120.0 s of 208.0 s). Starts after the opening phrase and ends before the louder 140–160 s passage. It is quiet and phrase-dynamic: ten-second short-term loudness runs −20.8 to −18.4 LUFS (LRA ≈ 5.9 LU, deliberately expressive rather than compressed), head −0.14 dB / tail −0.60 dB vs mean, no > 6 dB spikes, and no clipping at source (TP −2.82 dBFS at the cut). It is the quietest source of the five and needed only ~+1.4 dB of gain.
- **Edit:** 2.0 s fade-in, 2.5 s fade-out; two-pass `loudnorm` to −18.0 LUFS (linear, TP −1.0 dBTP); +0.40 dB post-MP3 calibration; MP3 128 kbps CBR joint stereo, 44.1 kHz, stereo, ID3 tags.
- **Final measured:** **−18.04 LUFS** integrated, LRA 6.0 LU, true peak **−1.01 dBFS** (closest to the ceiling of the five, still ≤ −1 dBTP); duration 120.03 s; 1,921,583 bytes.
- **Alternative checked:** [Liwa Oasis | Emirati Traditional Instrumental Music](https://www.youtube.com/watch?v=JvFePHtICq8) (channel Alex Gear Grind, 273 s) was downloaded and measured (−13.2 LUFS overall, LRA 5.7; steadiest 90 s window 38–128 s ≈ −13.3 LUFS / LRA 2.4). The lead-selected Vagrant Verse upload was kept because it is explicitly titled as UAE oud, already mastered quietly, and chosen by the lead; Liwa remains a scratch fallback only.

### `ethiopia-beset.mp3` — ethiopia theme

- **Source:** [Best of Beset Ethiopian classical music](https://www.youtube.com/watch?v=CaBHVdhZ9ng) — channel **Derash Commission Agent**, uploaded 21 Oct 2022, length 5:15 (315 s; measured 315.30 s). The upload has no description, so the performers/arrangers behind "Beset" are not identified in the metadata available to us.
- **Rights:** Provided by the site owner for this portfolio; used at the owner's direction. **Not an open licence** — © the uploader/rights holders; verify reuse/re-distribution permission before redistributing.
- **Excerpt used:** **218.0–308.0 s** (90.0 s of 315.3 s). The upload falls almost silent around 200–212 s (a track/medley break), so 218 s starts cleanly in the calmer second half and ends before the file's final fade. Ten-second short-term loudness runs −14.5 to −12.0 LUFS, LRA ≈ 2.7 LU, head −1.18 dB / tail +0.07 dB vs mean, no > 6 dB spikes.
- **Edit:** 2.0 s fade-in, 2.5 s fade-out; two-pass `loudnorm` to −18.0 LUFS (linear, TP −1.0 dBTP); +0.40 dB post-MP3 calibration; MP3 128 kbps CBR joint stereo, 44.1 kHz, stereo, ID3 tags.
- **Final measured:** **−18.04 LUFS** integrated, LRA 2.8 LU, true peak **−8.62 dBFS**; duration 90.04 s; 1,441,624 bytes.

### `uk-countryside.mp3` — london theme

- **Source:** [British Countryside | Traditional UK Folk Instrumental Music for Relaxing | No Copyright](https://www.youtube.com/watch?v=9ZKb3DyOICI) — channel **NOAVRATONE**, uploaded 26 Nov 2026, length 3:21 (201 s; measured 201.46 s). The uploader describes an original British folk instrumental with fiddle, Celtic harp, acoustic guitar, concertina and tin whistle.
- **Rights:** Provided by the site owner for this portfolio; used at the owner's direction. The title contains "No Copyright" but **no licence deed or terms were verified**; it is not treated as an open licence — © NOAVRATONE; verify reuse/re-distribution permission before redistributing.
- **Excerpt used:** **21.0–111.0 s** (90.0 s of 201.5 s). Avoids the quieter intro (0–12 s) and the drop at 120–125 s; ten-second short-term loudness runs −14.8 to −12.8 LUFS, LRA ≈ 1.8–2.0 LU, head −0.07 dB / tail +0.57 dB vs mean, no > 6 dB spikes.
- **Edit:** 2.0 s fade-in, 2.5 s fade-out; two-pass `loudnorm` to −18.0 LUFS (linear, TP −1.0 dBTP); +0.40 dB post-MP3 calibration; MP3 128 kbps CBR joint stereo, 44.1 kHz, stereo, ID3 tags.
- **Final measured:** **−18.03 LUFS** integrated, LRA 2.5 LU, true peak **−5.66 dBFS**; duration 90.04 s; 1,441,658 bytes.

## Verification and method

- **Not auditioned by ear.** This build environment has no audio playback/audition step. Selection and quality checks used metadata, full-track EBU R128 loudness curves (momentary 400 ms / short-term 3 s / true peak sampled every 100 ms), ten-second and five-second boundary statistics, head/tail level matching, spike counts above the window mean, and (for the prior round) spectrogram/envelope tooling. Subjective impressions are not claimed.
- **Decode:** every final MP3 passes `ffmpeg -v error -i <file> -f null -` with no output. ffprobe confirms MP3, 44.1 kHz, stereo, ~128 kbps CBR, durations 90–120 s.
- **Loudness (final MP3, loudnorm measurement / EBU R128):**

| File | Duration | Integrated | LRA | True peak | Size |
| --- | --- | --- | --- | --- | --- |
| `iwacu.mp3` | 120.03 s | −18.04 LUFS | 1.2 LU | −3.92 dBFS | 1,921,473 B (1.83 MiB) |
| `india-classical.mp3` | 100.05 s | −18.03 LUFS | 3.3 LU | −6.11 dBFS | 1,601,813 B (1.53 MiB) |
| `uae-oud.mp3` | 120.03 s | −18.04 LUFS | 6.0 LU | −1.01 dBFS | 1,921,583 B (1.83 MiB) |
| `ethiopia-beset.mp3` | 90.04 s | −18.04 LUFS | 2.8 LU | −8.62 dBFS | 1,441,624 B (1.37 MiB) |
| `uk-countryside.mp3` | 90.04 s | −18.03 LUFS | 2.5 LU | −5.66 dBFS | 1,441,658 B (1.37 MiB) |

- **Loudness pipeline:** cut + fades → linear two-pass `loudnorm` to −18.0 LUFS / −1.0 dBTP → 128 kbps MP3 → measured MP3 → +0.40 dB calibration (the encoder consistently reduced measured integrated loudness by ≈0.4 dB) → re-measured. Final MP3s land at −18.03 / −18.04 LUFS.
- **Loop seams:** every file begins at the start of a steady musical passage and ends at a matching or quieter phrase boundary; 2 s fade-in and 2.5 s fade-out are baked in. The player uses `<audio loop>`, so the seam is a short quiet reset rather than a crossfade. All final files were checked for boundary silence/click risk via the last/first seconds of the loudness trace.

## Playback levels

- Files are mastered at ≈ −18 LUFS so the site player can run them quietly under text. `tracks.js` sets theme volumes to **0.28** (moon, burundi, dubai, ethiopia) and **0.26** (india, london), and `js/music.js` applies its own cap. **The low playback volume is intentional** — this is a background score, not a foreground player; there is no mute control by design.
- Metadata lives in [`assets/data/tracks.js`](../data/tracks.js). Research and raw material are kept locally in `.local/round3-media/` (not deployed).

## Loop-recipe summary

| Theme | File | Source excerpt | Treatment |
| --- | --- | --- | --- |
| moon, burundi | `iwacu.mp3` | Iwacu — 12.0–132.0 s (120 s) | 2 s in / 2.5 s out, two-pass loudnorm, −18.04 LUFS, 128 kbps |
| india | `india-classical.mp3` | Indian Classical Fusion Part 28 — 110.0–210.0 s (100 s) | 2 s in / 2.5 s out, two-pass loudnorm, −18.03 LUFS, 128 kbps |
| dubai | `uae-oud.mp3` | United Arab Emirates — Oud — 12.0–132.0 s (120 s) | 2 s in / 2.5 s out, two-pass loudnorm, −18.04 LUFS, 128 kbps |
| ethiopia | `ethiopia-beset.mp3` | Best of Beset — 218.0–308.0 s (90 s) | 2 s in / 2.5 s out, two-pass loudnorm, −18.04 LUFS, 128 kbps |
| london | `uk-countryside.mp3` | British Countryside — 21.0–111.0 s (90 s) | 2 s in / 2.5 s out, two-pass loudnorm, −18.03 LUFS, 128 kbps |

## Superseded Round 2 tracks — REMOVED (recoverable from git history only)

The following open-licence recordings are **no longer referenced by `tracks.js`** and are not part of the Round 3 mix. Their files were removed from this folder in Round 3. They retain their original licences if ever restored from git history:

| Old theme / file | Old track | Old artist | Old licence | Old source |
| --- | --- | --- | --- | --- |
| `moon` → `moon.mp3` **REMOVED** | Clair de lune (Suite bergamasque) | Claude Debussy · Laurens Goedhart (piano) | CC BY 3.0 (recording) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Clair_de_lune_(Claude_Debussy)_Suite_bergamasque.ogg) |
| `burundi` → `burundi.mp3` **REMOVED** | Burundi Cithar | Traditional Burundian recording · Thomas Ladonne (taper) | CC BY-SA 2.5 | [Internet Archive](https://archive.org/details/ThomasLadonne_Burundi_Traditional) |
| `india` → `india.mp3` **REMOVED** | Haratanaya Sree | Veena Kinhal (veena) | CC0 1.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Veena_Kinhal_-_01_-_Haratanaya_Sree.ogg) |
| `dubai` → `dubai.mp3` **REMOVED** | Hijaz medley | Maya Alkateb, Maria T., Tiffany S., Kathleen Kuo, Shaun Williams, Dena El Saffar, Tim Moore | CC BY 3.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Hijaz_medley-_Dulab_Hijaz,_Foq_El_Nakhal,_Hali_Hali_Hal.webm) |
| `london` → `london.mp3` **REMOVED** | Second Suite in F, I. March | Gustav Holst · 553rd US ANG Band of the Northeast | Public domain (US Govt recording) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Second_Suite_in_F_for_Military_Band_-_I._March,_Morris_dance,_Swansea_Town,_Claudy_Banks_-_United_States_Air_National_Guard_Band_of_the_Northeast.mp3) |
| `ethiopia` → `ethiopia.mp3` **REMOVED** | David's Harp | Traditional Ethiopian recording · Thomas Ladonne (taper) | CC BY-SA 2.5 | [Internet Archive](https://archive.org/details/ThomasLadonne_Ethiopia_Traditional) |

Old Round 2 notes that remain useful for context: the Burundi Cithar file was a cithara recording (not ingoma drums); the Dubai file was a Levantine/Egyptian Hijaz medley recorded at Indiana University; the London file was Holst's English folk-tune march in a US Air National Guard Band recording. None of those are used by the active Round 3 score.
