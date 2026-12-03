Whistleblower Lab website — full export

OPEN: Home.dc.html in a browser (served over http, e.g. "python3 -m http.server" in this folder).

Pages (14): Home, Research, Projects, People, Publications, News,
Project HFT, IPDFT, Power, PQC, SecondBrain, Sentinel, Swarm, TCPIP.

Project Power, Project Sentinel and Project TCPIP are the rewritten versions
(content written into the page). The previous CMS-driven versions are in archive/.

Content: pages load live content from Sanity (cms.js). If Sanity is unreachable
(e.g. not on an allowed domain) they fall back to content/snapshot.json.
News.dc.html also shows a pinned SENTINEL work-in-progress post defined in the page.

Runtime: support.js renders the .dc.html pages. Keep it next to the pages.
Assets: assets/ (brand, cards, people, projects).
