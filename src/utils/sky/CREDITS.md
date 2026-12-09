# Credits for the sky data

The "In the sky" section of an astrophotography image uses these, for its finder chart and the constellations it names.
`npm run sky-charts` fetches the first three.

- `bright-stars.json`: every star brighter than magnitude 6.5 in the Yale Bright Star Catalog, 5th revised edition (Hoffleit and Warren 1991), from [VizieR's catalog V/50](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=V/50) at CDS, Strasbourg.
  Each star is its J2000 right ascension and declination in degrees, then its V magnitude.
- `constellation-lines.json`: from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn, under the BSD license below.
  Its lines follow the IAU's constellation charts.
  Each is a list of lines for each constellation, by its IAU abbreviation, each line a list of J2000 right ascensions and declinations in degrees.
- `star-names.json`: the names of the stars brighter than magnitude 4 that have one, from the [IAU Catalog of Star Names](https://www.iau.org/public/themes/naming_stars/), kept by the IAU's Working Group on Star Names and released under Creative Commons Attribution.
  Each star is its J2000 right ascension and declination in degrees, its V magnitude, then its name, brightest first.
- `constellation-boundaries.ts`: Identification of a Constellation from Position (Roman 1987, PASP 99, 695), from [VizieR's catalog VI/42](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=VI/42).

## d3-celestial's license

Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
