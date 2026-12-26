# Music credits — six recorded scores

The site no longer synthesises its background score. Six **real recordings** are shipped as loop-ready MP3s in this folder (128 kbps, fades, loudness-matched, trimmed for looping; 30.5 MB total). They are started by the single "Enter the night" gesture and stay on across every world through the world portal. There is no mute switch.

| Theme | Track | Artist / performers | Licence | Source |
| --- | --- | --- | --- | --- |
| `moon` | **Clair de lune** (from *Suite bergamasque*) | Claude Debussy (composition, public domain) · **Laurens Goedhart**, piano | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) (recording) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Clair_de_lune_(Claude_Debussy)_Suite_bergamasque.ogg) |
| `burundi` | **Burundi Cithar** | Traditional Burundian recording · **Thomas Ladonne** (taper) | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Internet Archive — ThomasLadonne_Burundi_Traditional](https://archive.org/details/ThomasLadonne_Burundi_Traditional) |
| `india` | **Haratanaya Sree** | **Veena Kinhal** (veena) · *Tribute to Veena Raja Rao* (2009) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) — credit given as courtesy | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Veena_Kinhal_-_01_-_Haratanaya_Sree.ogg) |
| `dubai` | **Hijaz medley** — *Dulab Hijaz · Foq El Nakhal · Hali Hali Hal* | **Maya Alkateb & Maria T.** (vocals), **Tiffany S.** (oud), **Kathleen Kuo** (violin), **Shaun Williams** (riqq), **Dena El Saffar** (violin), **Tim Moore** (dumbek) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Hijaz_medley-_Dulab_Hijaz,_Foq_El_Nakhal,_Hali_Hali_Hal.webm) |
| `london` | **Second Suite in F for Military Band** — I. March: *Morris dance, Swansea Town, Claudy Banks* | **Gustav Holst** · 553rd United States Air National Guard Band of the Northeast · Maj. **Patrick M. Jones**, conductor | Public domain (US Government performance and recording; Holst composition public domain) · [PD Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Second_Suite_in_F_for_Military_Band_-_I._March,_Morris_dance,_Swansea_Town,_Claudy_Banks_-_United_States_Air_National_Guard_Band_of_the_Northeast.mp3) |
| `ethiopia` | **David's Harp** | Traditional Ethiopian recording · **Thomas Ladonne** (taper) | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | [Internet Archive — ThomasLadonne_Ethiopia_Traditional](https://archive.org/details/ThomasLadonne_Ethiopia_Traditional) |

## Notes and honest limits

- **Source recordings are not new compositions of mine.** They are openly licensed field recordings/performances chosen per shore; I edited them into loop-ready excerpts (trim, fades, loudness normalisation, 128 kbps MP3). Where the source is CC BY-SA, the edited track is shared under the same licence.
- **Burundi** is a traditional Burundian **cithara** recording (the inanga-family harp-lute heard in the Great Lakes region), not a named ingoma drum ensemble recording. The ingoma-style pulse you can play on the page is a small Web Audio percussion toy — it is an impression, not a recording of the Royal Drummers.
- **Dubai** is a **Levantine/Egyptian Hijaz repertoire** recorded live at Indiana University’s Archives of Traditional Music (31 Jan 2014) — a traditional Arabic ensemble with vocals, not an Emirati-specific recording. It was the closest strong open-licensed traditional piece found; this caveat is repeated in the world credit.
- **London** uses an English folk-tune march by Holst in a public-domain US Air National Guard Band recording (1992). It is repertoire connected to England, not a modern London pop recording.
- **India** is a Carnatic veena recording, CC0.
- The six tracks were selected from open-licensed candidates by metadata, licence and spectrogram/loudness checks; they were **not auditioned by ear** in this build environment. Tracks are complete loop-ready edits, not 10-second samples, and the player never stops a track on a timer. Music starts only after a gesture the browser accepts (the Enter button, or one tap on a direct link).
- Metadata lives in [`assets/data/tracks.js`](../data/tracks.js); research notes are kept locally in `.local/audio-research/` (not deployed).

## Loop-recipe summary

| Theme | Source treatment |
| --- | --- |
| moon | Full Goedhart recording excerpt, gentle fade in/out, ≈ −18.3 LUFS, 128 kbps |
| burundi | Thomas Ladonne field recording, trimmed, fades, loudness-matched, 128 kbps |
| india | Veena Kinhal recording, trimmed, fade, loudness-matched, 128 kbps |
| dubai | Hijaz medley audio excerpt, fade, loudness-matched, 128 kbps |
| london | Holst march excerpt, fade, loudness-matched, 128 kbps |
| ethiopia | David's Harp field recording, trimmed, fades, loudness-matched, 128 kbps |
