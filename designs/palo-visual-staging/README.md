# PALO visual staging preview

This snapshot captures the 18 December 2026 redesign for review. It includes the illustrated homepage and its five journeys, the Tri-Graph workflow, Academy previews and technical resources, and the visual archive with 16 illustrated cards and 20 verified LinkedIn references.

## Run the preview

From the repository root, run:

```sh
python3 designs/palo-visual-staging/serve.py
```

Open [the English review index](http://127.0.0.1:8775/review.html). Choose **Italiano** to open the Italian index, or open [the homepage](http://127.0.0.1:8775/) to follow the five illustrated journeys. The index distinguishes Guides, Applied cases, Documentation, and Assessments with separate images and entry points. The [staging changelog](http://127.0.0.1:8775/CHANGELOG.html#visual-navigation-update-18-december-2026) records the changes.

The server listens on localhost. Files present in the snapshot take precedence. Other public paths are fetched from `paloframework.org`, so media and downloads outside the snapshot may require internet access. This directory is outside the production build manifest.

## Production navigation

The [Resource finder](https://paloframework.org/explore/) went live on 18 December 2026. The snapshot includes the public English and Italian paths, homepage links, and changelog as served on Hostinger.

## PALO Atlas and observatories

The Atlas and the observatories update went live on 18 December 2026. See the [PALO Atlas](https://paloframework.org/PALO_PlatformMap.html#atlas-journey), [Observatories](https://paloframework.org/PALO_Observatories.html#observatory-register) and [production changelog](https://paloframework.org/CHANGELOG.html#palo-atlas-update-18-december-2026). The release was verified on the public site at 320, 390, 768 and 1440 px.

Open the [PALO Atlas](http://127.0.0.1:8775/PALO_PlatformMap.html#atlas-journey) to choose one of the six lifecycle phases. The phase, stakeholder, delivery state and evidence filters drive the same route cards and table. [The assessment entry point](http://127.0.0.1:8775/PALO_PlatformMap.html?phase=assess#navigation-map) opens the matching phase directly.

## Verification

The staging baseline covered 156 public pages. Browser checks recorded 468 page and viewport combinations at 320, 390 and 1440 px. The staging review also exercised interactive tools, the four featured content categories, and navigation from the homepage to Tri-Graph. The English and Italian review indexes were verified at the same widths. Academy checks covered the previews and player links.
