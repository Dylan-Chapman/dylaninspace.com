# Interpreting stellar measurements

## Comparing a star with the Sun

A star twice as wide as the Sun has twice its radius.
Luminosity tells us how much light the star gives off in all directions.
How bright it looks from Earth also depends on its distance and the dust between us and the star.

Gaia estimates radius, luminosity and mass by fitting models to observations.
A narrow range tells us little if the model is a poor match for the star.
For example, two stars too close to see apart can look like one unusually luminous star.

- In a new release, Gaia can give a star a different number or distinguish several stars where it once saw one.
  Use [Gaia's probable matches](https://gea.esac.esa.int/archive/documentation/GDR4/Catalogue_consolidation/chap_cu9dr3xm/sec_cu9dr3xm_table_generation/) and leave out ambiguous matches.
- The [DR3](https://gea.esac.esa.int/archive/documentation/GDR3/Data_analysis/chap_cu8par/sec_cu8par_apsis/ssec_cu8par_apsis_flame.html) and [DR4](https://gea.esac.esa.int/archive/documentation/GDR4/Data_analysis/chap_cu8par/sec_cu8par_apsis/ssec_cu8par_apsis_flame.html) versions of Gaia's FLAME model use different quality flags.
  A warning about mass can still leave a useful estimate of radius.
- [StarHorse](https://gaia.aip.de/metadata/gaiaedr3_contrib/starhorse/) combines Gaia observations with light measured by [other surveys](https://doi.org/10.1051/0004-6361/202142369).
  Its estimates of mass, surface gravity and temperature give us another way to check the radius and luminosity Gaia estimates for a star.
  Since the catalogs share observations, they can agree even when both are wrong.

## Reading the catalogs

- [SIMBAD spectral types](https://simbad.cds.unistra.fr/Pages/guide/chD.htx) can include a luminosity class such as III for a giant.
  A class alone gives no particular radius or luminosity.
  A colon marks uncertainty, and a composite type can describe more than one star.
- [Proper motion](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html) describes how fast a star moves across the sky as seen from Earth.
  A nearby star can appear to move faster than a more distant one traveling at the same speed.
- [Gaia DR4's planet candidates](https://gea.esac.esa.int/archive/documentation/GDR4/Gaia_archive/chap_datamodel/sec_dm_performance_verification/ssec_dm_gaia_exoplanet_candidates.html) include any star with more than a 1 in 10 chance of having a planet, and many of the rest have a faint star circling them instead.
  The script keeps those more likely than not to be planets that are lighter than 13 times Jupiter's mass, even at the heaviest Gaia allows.
- The NASA Exoplanet Archive's [list of TESS candidates](https://exoplanetarchive.ipac.caltech.edu/docs/API_TOI_columns.html) marks each one's standing.
  The script keeps only "PC", a candidate no one has confirmed or ruled out yet.
- [Gaia's variability summary](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_variability_tables/ssec_dm_vari_summary.html) describes the brightness changes Gaia sampled.
  Even a large change can go unrecorded if a brief eclipse falls between visits.
  A typical cycle for stars of the same kind can give the reader a sense of the timescale without suggesting Gaia measured this star's period.
