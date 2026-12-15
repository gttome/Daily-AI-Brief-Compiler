# Fixed legacy artifact and private reader delivery

The original 3,387 routes are a fixed Git tree under site/ at 1c79a3ebee69546afe3c9f8b114b239affac05e7. Its 962,807,579 file bytes contain no later edition. Build a clean private export with the following command from a trusted full checkout containing that commit. Choose a fresh destination outside the working tree.

~~~bash
python3 -I continuity/split_delivery.py --legacy /tmp/brief-legacy-export
~~~

The export reproduces the original December 15 homepage. Never deploy that export alone as the live site. It requires a separately qualified delivery origin for newer pages, the current homepage, feeds, search, changing runtime files and authenticated services.

The existing post-release run writes daily/CYCLE/edge.json and daily/continuity-index/edge.json on operations-reports only after matching delivery and distribution records, archive validation and the frozen path checks. These records describe the candidate, never the measured production size. Consult storage.json for the actual public deployment. New files and replacements are read separately from the verified reader release and its matching history commit. The ZIP lacks recordings and some shared dependencies. Keep the audio release, image pins, authenticated services and original HTTP URLs.

The private continuity reader uses the current record for discovery and the prior cycle's dated record for older packages. Verify the archive digest before serving an entry. Never execute downloaded code in the server or forward browser credentials. Retain the bundled December 15 fallback. Missing records must leave the public publisher and its byte limits intact. Roll back the private reader to its previous saved version if necessary. Revert the optional reporter step through a protected change to stop index updates. Preserve existing reports and releases.

Promotion requires routing every new page, direct media, subscribed feed and interactive service through a public origin with equivalent support. A static github.io host cannot route arbitrary missing URLs to a server worker. Do not claim a capacity saving from this candidate while the existing reader and image publishers still upload full sites.
