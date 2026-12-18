# Stellar measurements in the four sample photographs

## Comparisons with the Sun using Gaia DR4

Across 210,376 saved stars, 9,227 have estimates of both width and light output in the panel.
Of those, 6,021 also have an estimated mass in the details.
Each cell below gives the count for the whole photograph and for the 100 brightest stars.

| Estimate               | Rosette | Pinwheel | California | Lower's |
| ---------------------- | ------: | -------: | ---------: | ------: |
| Width and light output | 2462/18 |   762/52 |    3663/21 | 2340/25 |
| Mass                   |  1649/5 |   537/41 |    2261/11 | 1574/15 |

For HD 279284, the summary reads "Gaia estimates it's twice as wide as the Sun and gives off six times as much light."
The ratio of diameters is the same as the ratio of radii.
Luminosity describes all the light the star emits, regardless of how bright it looks from Earth.

- Match each star through [Gaia's probable matches](https://gea.esac.esa.int/archive/documentation/GDR4/Catalogue_consolidation/chap_cu9dr3xm/sec_cu9dr3xm_table_generation/), requiring a single match in both directions.
  Keep the DR3 positions, distances and temperatures.
- Require a well-measured parallax, a good fit to one star, no variability classification or hot-star fit and no SIMBAD kind beyond a star or high proper motion star.
  Exclude O, B and A spectra.
  Require a DR4 temperature from 4,000 to 7,000 K within 10% of the saved temperature.
- Check [DR4 FLAME flags](https://gea.esac.esa.int/archive/documentation/GDR4/Data_analysis/chap_cu8par/sec_cu8par_apsis/ssec_cu8par_apsis_flame.html) and require parallax-based DR3 estimates.
  Both releases must give bounds within 15% for radius and 30% for luminosity.
  For the two FLAME radii, allow the larger estimate to exceed the smaller by at most 20%.
  Allow 30% for the two luminosities.
  Check the radius against the DR3 GSP-Phot estimate as well.
  If that check fails, require the DR4 GSP-Phot radius to agree within 20% and StarHorse to support both radius and luminosity.
- For mass, require bounds within 15% in both releases, no DR3 warning and agreement within 10%.
  Omit the mass if a usable StarHorse estimate differs by more than 20%.
  If DR3 gives no mass, accept a DR4 estimate with bounds within 15% only when StarHorse supports the radius and luminosity, agrees on mass within 10% and gives a surface gravity of at least 4 in log g.
  The releases share observations and some models, so agreement only checks consistency.
  The third DR4 flag digit can warn about the uncertainties even when the estimates agree.
  The panel rounds the estimates and leaves out ages.

### What the StarHorse check adds

Removing the DR3 radius and luminosity checks would raise coverage from 6,939 to 12,701 stars while keeping the DR3 parallax, temperature and classification checks.
Of the 5,762 additional stars, 4,351 had usable StarHorse fits in the exploratory queries.
Only 71% of those agreed on luminosity within 30%, compared with 90% among the 5,282 checkable stars in the original selection.
Gaia and StarHorse share observations, so these percentages describe agreement, not accuracy.

For 3,756 of the additional stars, only the extra DR3 GSP-Phot radius check failed.
The alternative check above retains 2,288 of them.
All of these are outside the brightest 100 in each photograph.
The mass checks add 2,031 estimates and remove 202 where StarHorse disagrees, including four of the bright selections.

The script asks VizieR for [StarHorse 2021](https://gaia.aip.de/metadata/gaiaedr3_contrib/starhorse/) by [Anders et al. (2022)](https://doi.org/10.1051/0004-6361/202142369), catalog I/354.
It matches the EDR3 number to DR3 and requires a zero output flag, astrometric fidelity above 0.9 and both reported bounds within 20% of the median mass, 10% of the median temperature and 0.2 dex of the median log g.
The ratio of stellar surface areas is the mass ratio divided by the surface gravity ratio.
Its square root gives the radius ratio, and multiplying the area ratio by the fourth power of the temperature ratio gives the luminosity ratio.
These combinations of separate medians are approximate checks.
Only Gaia's DR4 estimates appear in the panel.

The four StarHorse queries returned 13.9 MB of uncompressed text and took about 94 seconds altogether on one run.
The script caches each answer, and the browser never queries VizieR for these checks.

## Gaia DR3 investigation

The first three additions below reached 618 stars, including 82 of the 400 bright selections.
HD 25329 moves about 2.2 arcseconds a year across the sky.
For HD 46150, the reader can now see that the V in its spectral type means it is on the main sequence.

### Coverage

Each cell gives the number of saved stars and, after the slash, the number among the first 100 in order of Gaia G magnitude in that photograph.
I matched the saved Gaia DR3 identifiers as strings, using the cached star queries to locate each field and fresh archive queries for the additional columns.
The counts include stars just outside the frame.
The thresholds below are editorial choices for these photographs.
Meeting a threshold does not establish that a model is correct.

| Measurement         |   Rosette | Pinwheel | California |   Lower's |
| ------------------- | --------: | -------: | ---------: | --------: |
| Saved stars         | 60081/100 | 5798/100 |  80968/100 | 63529/100 |
| SIMBAD spectrum     |    423/76 |   102/15 |     225/86 |    151/56 |
| Explained class     |    221/51 |     40/2 |       31/6 |     57/17 |
| Proper motion       | 60081/100 | 5798/100 |  80968/100 | 63529/100 |
| Precise motion      |  16136/75 |  4277/74 |   30232/80 |  18552/83 |
| Fast and precise    |      18/1 |     29/2 |       39/3 |      10/1 |
| Variability summary |    453/15 |     96/2 |      704/6 |     265/5 |
| Usable range        |       1/0 |      4/1 |      173/2 |       7/0 |
| Period or frequency |      91/0 |      6/1 |      227/1 |      95/0 |
| Period candidates   |      10/0 |      3/1 |       27/1 |       7/0 |
| Any new detail      |    237/51 |     68/4 |     241/10 |     72/17 |

- [SIMBAD spectral types](https://simbad.cds.unistra.fr/Pages/guide/chD.htx) give a luminosity class separately from the temperature class.
  Keep the original type and explain a single clear [class I through V](https://www.astronomy.ohio-state.edu/thompson.1847/1101/lecture_temperature_brightness.html), even when common O-star suffixes or [marks for strontium and silicon](https://stdatu.stsci.edu/spec_class/spec_class_tables.html) follow the class.
  Leave composites, ranges and uncertain types alone.
  A class alone gives no particular radius or luminosity.
- [Gaia's main catalog](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html) gives total angular motion and errors on the two components.
  Require motion at least ten times the square root of the sum of the squared errors, at least ten visibility periods, RUWE at most 1.4 and multiple peaks in at most 2% of windows.
  The counts use the saved rounded RUWE, while fetching checks the original value.
  Show only rates of at least 100 milliarcseconds per year to draw attention to unusually fast apparent motion without inferring space velocity.
- [Gaia's variability summary](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_summary.html) gives the G range after trimming 5% from each end.
  Require a stellar variability classification, at least 30 selected visits, a trimmed span of at least 0.1 magnitude, an interquartile range of at least 0.03 and scatter at least three times the root mean square measurement error.
  Sampling varies by field, so the counts cannot tell us which field has more variable stars.
  The observed spread may miss eclipses or include blended light.

### Periods and amplitudes

Only two of the 400 bright selections pass even preliminary period checks.
These checks require a matching Gaia variability class.
Keep typical times in the summary until an individual cycle can be checked against the light curve.
Small formal errors alone cannot distinguish a period from an alias or a multiple of the period.

- [Eclipsing binaries](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_eclipsing_binary.html) have 342 fits, of which 22 have two Gaussian eclipses without a cosine term, ranking at least 0.6 and fractional frequency error below 1%.
  An eclipse depth measures one dip relative to the fitted baseline.
- [Rotation](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_rotation_modulation.html) has 48 fits, of which nine have at least three segments and period error below 10% with an RS or solar-like classification.
- [RR Lyrae](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_rrlyrae.html) and [Cepheids](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_cepheid.html) have eight and one fits respectively.
  Six and one have a single reported mode, period error below 1% and G peak-to-peak amplitude error below 10%.
  These seven would be the first to check for a sentence such as "Gaia saw it brighten and fade about every 12 hours."
- [Long-period variables](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_long_period_variable.html) have 17 frequencies, six with fractional error below 10% and matching class.
  [Main-sequence oscillators](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_ms_oscillator.html) have three frequencies, all with false alarm probability below 0.001.
  The amplitude of one component in these fits cannot stand in for the full brightness change.

### Radius, luminosity, mass and age

The second row for each estimate counts candidates after checking the reported bounds and flags.
These are upper limits on useful coverage.

| Estimate         |  Rosette | Pinwheel | California |  Lower's |
| ---------------- | -------: | -------: | ---------: | -------: |
| GSP-Phot radius  | 22965/71 |  2499/79 |   36406/53 | 26195/69 |
| Candidates       |  3657/22 |   870/54 |    5872/32 |  3912/35 |
| FLAME radius     | 13780/61 |  1792/79 |   23734/51 | 16053/67 |
| Candidates       |  3785/24 |   889/54 |    6124/33 |  4037/35 |
| FLAME luminosity | 13780/61 |  1792/79 |   23734/51 | 16053/67 |
| Candidates       |  3785/24 |   889/54 |    6121/33 |  4038/35 |
| FLAME mass       |  7988/58 |  1049/77 |   11017/49 |  9043/66 |
| Candidates       |   2882/8 |   672/48 |    4435/16 |  3151/17 |
| FLAME age        |  7100/44 |  1009/74 |   10254/38 |  8179/55 |
| Candidates       |   1250/8 |   231/41 |    1947/11 |  1405/14 |

Require saved parallax at least ten times its error, RUWE at most 1.4, temperature from 4,000 to 7,000 K, no saved hot-star fit or variability class and no SIMBAD kind beyond a star or high proper motion star.
Both bounds must lie within 15% for radius or mass, 30% for luminosity and 25% for age.
For [FLAME](https://gea.esac.esa.int/archive/documentation/GDR3/Data_analysis/chap_cu8par/sec_cu8par_apsis/ssec_cu8par_apsis_flame.html), require the second flag digit to be zero for a parallax-based estimate and both digits zero for mass and age.

Of 14,288 stars passing both radius checks, 10,049 have intervals that do not overlap.
The fits share inputs, so even agreement would be weak evidence of accuracy.
Dust, unresolved companions and a mistaken temperature can affect both radius and luminosity.
The [Gaia team's validation](https://dms.cosmos.esa.int/COSMOS/doc_fetch.php?id=1612899) also explains the solar metallicity assumption behind mass and age.
The DR3 results alone gave too little confidence to publish these estimates.

### Cost of the DR3 additions

- Four circular searches for motion and quality columns returned 32.22 MB of uncompressed CSV in 13 to 35 seconds each.
  They included extra sky and repeated identifiers.
  The fetch script adds the columns to the existing sky query, so its first run needs a new answer for that query.
- Queries by Gaia identifier ranges for the six period tables returned about 75 KB in 63 seconds combined.
  The variability summary took 18 seconds for 196 KB.
  The fetch script requests only classified stellar variables in batches of 1,000, one additional batch per sample field at these counts.
- Joining the stellar models by sky position timed out or gave incomplete results.
  Querying the model table directly over ranges of Gaia identifiers sharing the same upper bits returned 12.95 MB in 16 to 21 seconds per field on the final runs.
  These timings measure exploratory queries, not a full refresh.
- The saved detail groups grew by 5,711 bytes in compact JSON.
  Of 824 groups in the sample build, 164 changed.
  Compressing each built group separately with gzip gave an increase of 4,232 bytes total and at most 52 bytes in one group.
  These figures cover the data alone and exclude the JavaScript that formats the rows.
  The binary star files are unchanged.
