# Third-party notices and asset provenance

The project's own source code is offered under the MIT license in `LICENSE`.
Third-party code and data retain their own licenses. In particular, the MIT
license for the project's code does not license the images or the city data.

## Software

- Astronomy Engine 2.1.19, Copyright © 2019–2023 Don Cross. MIT License;
  copyright and license text are included in `vendor/astronomy-engine/astronomy.mjs`.
- Three.js, Copyright © 2010–2025 three.js authors. MIT License;
  see `vendor/three/LICENSE`.

## City data

`data/cities.json` contains selected GeoNames data from the `cities15000`
extract, retrieved 2026-12-27. Source: GeoNames,
https://www.geonames.org/ and https://download.geonames.org/export/dump/.
The dataset identifies its license as Creative Commons Attribution 4.0:
https://creativecommons.org/licenses/by/4.0/. The data was filtered to a selection
of cities and reformatted as JSON; the source identifies no measured elevation
for the resulting entries, which use an explicit zero-height default.

## Image textures

### `earth_bluemarble.jpg` — Blue Marble

Source as identified by the project owner: NASA Visible Earth, Blue Marble,
https://visibleearth.nasa.gov/collection/1484/blue-marble; preprocessing by
Sean Bradley, https://sbcode.net/topoearth/blue-marble-texture-86400x43200/#license.
The supplied file is 5400 × 2700 pixels; its byte-for-byte identity with any
specific download on the linked site has not been independently established.
The provider states that modifications to the source data are Copyright © 2020
Sean Bradley, requires an accessible attribution linking to the provider's page,
and specifies additional conditions and disclaimers at the link above. The
provider's name or site must not imply endorsement. The data must not be used
for navigation, safety or other purposes requiring precise data. Consult the
linked terms and the conditions of any underlying source data; do not treat this
asset as covered by this project's MIT license.

### `earth-night-texture.jpg` — Earth at night

“Solarsystemscope texture 8k earth nightmap”, by Solar System Scope,
https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_8k_earth_nightmap.jpg.
The Commons file page identifies the license as Creative Commons Attribution
4.0 International (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/.
Original provider: https://www.solarsystemscope.com/textures/.
The local file's SHA-1 is `cd80ca14371812fe59df14d5f9b1fda19f78ab55`, matching
the checksum recorded on the Commons file page (verified 2026-12-27). No
file-level modification has been identified; the application projects and
blends the texture at runtime. The Commons description says the imagery is
based on NASA data and includes saturation adjustments and fictional infill.
Credit the creator, link to the source and license, and indicate any changes.

### `sun-texture.jpg` — Sun

Generated with ChatGPT and supplied by a project contributor. The texture is
illustrative; it is not an observational map of the solar surface.

### `moon-texture-{1k,2k,4k,8k}.jpg` — Moon

“Moon texture”, NASA's Scientific Visualization Studio, via Wikimedia Commons:
https://commons.wikimedia.org/wiki/File:Moon_texture.jpg. Original NASA source:
https://svs.gsfc.nasa.gov/4720. The Commons file page identifies the NASA image
as public domain in the United States as a U.S. federal government work; NASA
media guidelines and any relevant jurisdiction-specific restrictions apply.
The project owner reports that the local copies were reduced in resolution;
they are 1000 × 500, 2000 × 1000, 4000 × 2000 and 8000 × 4000 pixels.
These modified files have not been matched byte-for-byte against a Commons version. The application also projects and
shades it at runtime. Attribution: NASA's Scientific Visualization Studio.

No NASA or third-party name or mark is intended to suggest endorsement of this
project. The project's use of imagery is for illustrative purposes; it is not
navigation or safety guidance.
