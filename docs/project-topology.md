# Funkciókapcsolati térkép

A forrás és a tesztek az elsődlegesek; ez navigációs index.

## Funkciók

[F] Korong–gömb átmenet → [M] src/morph.mjs, [M] src/app.js shader és állapot → időzített 3 másodperces átmenet, megfigyelői irányok és vázlatos égitestjelölők.
! Az átmenet sugárirányban körívekké hajlítja a korongot; a shader, a várospozíciók és a felülethez illeszkedő lokális iránykeret ugyanazt a hajlásszöget használja. A kamera forgatása és nagyítása az animáció alatt is működik; a felhasználói elmozdulások megmaradnak az automatikus mozgás mellett.
! Az AU távolságok fizikailag számítottak, a földközeli jelölők távolsága szemléltető. A kamerahatárok az átmenettel együtt változnak; korongnál nincs kamera a sík alatt, gömbnél mindkét pólus megközelíthető.

[F] Földkorong és helyi Nap- és Hold-irányok → [M] src/app.js → [M] src/projection.mjs, [M] src/astronomy/direction.mjs → [X] Astronomy Engine, [D] data/cities.json, [D] earth_bluemarble.jpg, [D] earth-night-texture.jpg, [D] moon-texture-{1k,2k,4k,8k}.jpg, [D] sun-texture.jpg.
! Az égitest iránya lokális horizonton értendő, és a vonal hossza nem Nap-távolság. A nyilak teljes geometriájának mérete a megfigyelőhöz mért kameratengelyes mélységgel arányos, ezért zoomoláskor közel állandó a képernyőméretük; a gömbök pozíciója és mérete külön számolódik.

[F] Égitestgömbök és Hold-textúra kalibráció → [M] src/sphere-placement.mjs, [M] src/moon-orientation.mjs, [M] src/app.js.
! A rádiógombbal, R billentyűvel vagy gamepad X-szel váltható méretmódban a korongnézeti gömbök sugara a helyi topocentrikus távolság és az égitest fizikai sugara alapján a valós szögátmérőt adja; a korábbi állandó méret az alapértelmezett; a pályák vastagsága a szakaszhoz tartozó szögmérettel arányosan változik, és a választás a permalinkben megmarad. A gömb- és pályavastagság 1800 ms alatt, megszakítható ease átmenettel változik; két váltott hangcsatorna játssza a módváltás hangját. A gömb középpontja az égitest irányegyenesén és a korongközéppont körüli sugáron belül van; a Nap képi textúrája közös csillagászati koordinátarendszerben fordul, a Hold helyi +Z tengelye a város felé mutat, a gömbök mélységteszttel takarják egymást, a holdi tengelyek és a Hold–Nap fényvektor közös csillagászati koordinátarendszerből származnak; a horizont alatt a gömbök a pályagörbével azonos, tükrözött magassági és sugárkorlátozással a korong alatt helyezkednek el, így az időbeli átmenetnek mindkét oldalon van végpontja.

[F] Holdtextúra LOD és égitestek látómezője → [M] src/body-visibility.mjs, [M] src/app.js → a Holdak egyenként, kameratávolság és GPU-limit alapján 1k/2k/4k/8k textúrát kapnak; a nagyobb képek igény szerint töltődnek, a korong–gömb átmenet, a gömbnézet és a Hold-kisnézet 1k-t használ; az átmenet közben nem indul új nagyfelbontású Hold-textúra letöltése. A Nap- és Hold-gömbök méretükkel együtt vizsgált, szögtartalékkal bővített kamera-frustumon kívül nem renderelődnek.

[F] Textúrák betöltésjelzése → [M] index.html, [M] src/style.css, [M] src/app.js → nappali, éjszakai, 1k/2k/4k/8k hold- és naptextúra külön állapota és lokalizált hibajelzése; a később indított LOD-betöltéseket is jelzi.

[F] Korong körüli rács → [M] src/app.js → állítható osztású, cián vonalháló; a korongsugártól a rács féloldaláig sugárirányban fakul, magassága a görbülő korong peremét követi, a korong–gömb átmenetben ease-out görbével eltűnik, visszafelé ease-in görbével tér vissza; irányváltáskor az aktuális áttetszőségről indul.

[F] Földkorong nappali–éjszakai textúramaszkolása → [M] src/earth-light.mjs → [M] src/app.js textúrashader.
! A terminátor három vonala külön kapcsolható és induláskor rejtett; a maszkolást a kapcsoló nem érinti. A nappali és éjszakai textúra ugyanazon vetületi UV alapján, −6° és +6° között simán keveredik. A 0°-os geometriai terminátor és a −6°/+6° szemléltető határok ugyanebből a Nap-vektorból, a textúrashaderben kerülnek a vetületre. A napfény iránya a kiválasztott UTC-t követi; a megfigyelőhöz számolt Nap-vektor Föld-középpontú közelítéssé alakul.

[F] Érintéses gesztusok → [M] src/touch-gestures.mjs, [M] src/app.js → fiók húzása, kétujjas időeltolás vagy pinch, hüvelykujj-zónával aktivált korong-hover.
! Az időgesztus a két érintés kezdeti középpontjától a képernyő 10% és 90% széleihez rendeli a ±24 órát; az elengedés középre állítja a csúszkát.

[F] Billentyű- és gamepad-súgó → [M] src/shortcut-help.mjs, [M] src/app.js → lokalizált saját tooltip a kapcsolókon, billentyű- és páros Xbox/PlayStation-jelölések a panelen; fókuszra és egérre is megjelenik.

[F] Gamepad-vezérlés → [M] src/gamepad.mjs, [M] src/app.js → szabványos DualSense-kiosztás: jobb stick kamera, L2/R2 analóg dolly, bal stick célpont, D-pad bal/jobb időléptetés és fel Most, L3 célpont- és távolság-visszaállítás a kamera irányának megtartásával, kör nézetváltás, L1 ad hoc hover a képernyő közepéről induló, a két stick eredőjével mozgatható mutatóval; L1 alatt a stickek nem mozgatják a kamerát, az L2/R2 dolly működik; a gamepad és az egér külön ad hoc nyílpárt, tooltipet és korongnézeti pályát kezel; háromszög a panelt és a kitűzést kapcsolja, négyzet 3D-canvas PNG mentése. A lekapcsolás elengedi az idővezérlést; a gamepadhez böngésző- és eszköztámogatás szükséges.

[F] Idő és ±24 órás léptetés → [M] src/app.js → közös UTC állapot → valamennyi város Nap- és Hold-iránya.
! A csúszka elengedése a kiválasztott időt megtartja és a fogantyút középre állítja. Az A/D billentyűk időalapú felfutással és lecsengéssel működtetik; az idő a ±24 órás kijelzési határon túl is lép, az elengedés a csúszkát azonnal középre állítja, a tehetetlenség pedig tovább hat. Nyomvatartáskor a time-shift.wav hang ismétlődik, az időléptetésével azonos exponenciális felfutással és lecsengéssel. Az S egy másodperces nyomvatartás után egy másodperc alatt a jelenre animál; a hangjelzés állítható valószínűségű. A jelentől több mint 48 órára az S és a Most gomb ugyanazzal a művelettel az égitestek és nyílcsúcsok kezdő és előre, egyetlen jelenidőpontra kiszámított végpontját térben interpolálja, nem a köztes időpontokat játssza le. A hangburkoló megszakításkor az aktuális hangerőről indul tovább. A W a nézetkapcsolóval azonos műveletet és a bővíthető listából választott, lehetőség szerint az előzőtől különböző hangot indítja. Induláskor a rendszer másodpercenként a valós időt követi; kézi időválasztás megállítja, a Most gomb újraindítja.

[F] Shift alatti helyi Hold-nézet → [M] src/app.js külön WebGL-nézet és helyi holdi koordináták → hoverelt vagy ad hoc megfigyelő a korongon és a gömbön; az égitestgömbök hoverje elrejti a kisnézetet. A Shift elengedése és az ablak fókuszvesztése elrejti a nézetet.

[F] Korong- és gömb-hover, valamint 48 órás pályák → [M] src/trajectories.mjs, [M] src/projection.mjs unproject, [M] src/app.js → helyi Nap/Hold nyilak, gömbök és áttetsző pályák.
! A szabadon mutatott felszíni ponton korong- és gömbnézetben is Nap- és Hold-nyíl jelenik meg; gömbnézetben a túloldali vagy a gömb által takart helyszíntalálatok nem írják felül a látható felszíni pontot; a pályagörbe csak korongnézetben látható. A pályák 90 másodperces mintákkal készülnek; a horizont alatti szakaszuk a korong alatt folytatódik, és a korong takarhatja. Az explicit városi nyíl/gömb hover elsőbbséget élvez.

[F] Hover-tooltip → [M] src/app.js, [M] src/compass.mjs, [D] locales/*.js → lokális azimut, 16 pontos lokalizált égtáj, magasság és horizontjelzés; szabad ponton mindkét égitest szerepel.

[F] Egyéni helyszín → [M] src/coordinates.mjs, [M] src/app.js → egy munkamenetben tárolt koordinátapár, magenta és cián nyilak, lokalizált koordinátás tooltip.

[F] Helyszín kiválasztása és hover → mindkét látható, azonos városhoz tartozó égitestgömb fehér körvonala → [M] src/app.js → [D] data/cities.json → megjelenített koordináták és égitestirányok.

[F] Vezérlőpanel → [M] index.html, [M] src/style.css, [M] src/app.js → fiók CSS-átmenettel, egér-hoverrel, érintéses és billentyűs fogantyúval, alapból bekapcsolt kitűzéssel. A becsukott panel fogantyúja az egér bal oldali 20%-os zónájában 72 px-ről 30vh-ra nő, középen maradva; nyitott panelnél 72 px marad. A Q billentyű a fogantyú műveletével váltja a panelt. A nem rögzített panel hoverre nyílik; a bal oldali egérkilépés nem zárja be, a jobb oldali kilépés zárhatja. Az A/D idővezérlés súgója lokalizált.

[F] Körkijelölés → [M] src/selection.mjs, [M] src/app.js → korongbeli középpont és sugár szerinti nyíl- és égitestszűrés; a kijelölt régió gömbnézetben és permalinkben megmarad; az ad hoc hover a régión kívül is működik. Shift + bal húzás, illetve az oldalsáv kapcsolója indítja, Escape és a kapcsoló alaphelyzetbe állítja. A körvonal csak rajzolás közben jelenik meg; a Shift-Hold-kisnézet korongbeli kijelöléskor inaktív.

[F] Permalink → [M] src/permalink.mjs, [M] src/app.js → URL-hash: nézetmód, kamera, idő vagy élő mód, helyszín, egyéni koordináták, körkijelölés, nyelv és kapcsolók; a hover kimarad. A kamera célpontja és gömbnézetben a visszaállítandó korongnézeti kameraállapot is szerepel benne.
! Az automatikus frissítés 300 ms késleltetésű, kamera- és időcsúszka-húzás alatt vár az elengedésre. Csak helyben, a #diagnostics hash-sel indítva a hash diagDistance, diagFit és diagCenteredFit mezői a kameratávolságot, a gömb befoglalásához szükséges távolságot és az eredményt közlik; a #diagnostics DOM JSON részletes kameraállapotot is tartalmaz.

[F] Nyelvválasztás → [M] src/i18n.mjs → [D] locales/*.js → felületi és dinamikus szövegek.
! Az automatikus mód a böngésző preferenciáit követi; ismeretlen nyelv és hiányzó fordítás esetén az angol a tartalék.

## Megosztott csomópontok

[M] src/time-key-motion.mjs: a billentyűs idővezérlés független, képkockasebességtől független sebességintegrátora.
[M] src/camera-constraints.mjs: a morfálási értékhez tartozó kameraszöghatár és távoli vágósík, valamint a korongon belül tartott kameracélpont. Korongnézetben jobb gombos húzás mozgatja a célpontot; a dupla kattintás a korong kijelölt pontjára, az egy másodpercen és egy pixelen belüli tripla kattintás a középpontba animálja, és az alapértelmezett kameratávolságot a kamera irányának megtartásával állítja vissza; a gömbre váltás középre animálja, visszaváltáskor az előző korongnézeti kameraállapot tér vissza. Gömbnézetbe lépéskor a vertikális és horizontális látószög alapján a teljes gömb biztonsági ráhagyással befér.
[M] src/earth-light.mjs: a helyi Nap-vektor Föld-középpontú iránnyá alakítása.
[M] src/projection.mjs: gömbi északi pólusú vetület és lokális iránykeret.
[M] src/sphere-placement.mjs és src/moon-orientation.mjs: gömbpozíció és Hold-tájolás.
[M] src/astronomy/direction.mjs: Astronomy Engine hívása, lokális észak–kelet–fel vektor előállítása.
[X] Astronomy Engine: helyben mellékelt MIT-licencű csillagászati könyvtár.
[M] src/app.js: jelenet, időállapot, vezérlők és csak helyi diagnosztikai kimenet.
[X] Three.js: helyben mellékelt WebGL renderer és kamera-vezérlés.
! A horizont alatti nyíl pontjait a shader képernyőpixelben méretezi; a láthatatlan találati geometria ettől független.

## Technikai topológia

[FN] project, unproject, localDirection → tests/projection.test.mjs.
! A szélesség radiánban értendő, a korong síkja X–Z; az északi póluson a hosszúság nem definiált. Kelet × észak = felfelé; a textúrashader ugyanazt a hosszúsági előjelet használja, mint a vetület.
[FN] direction → tests/solar.test.mjs, tests/moon.test.mjs; a kimenet lokális észak, kelet, fel egységvektor.
[FN] refresh → vetület és minden város Nap- és Hold-iránya → WebGL-jelenet és diagnosztikai DOM.
