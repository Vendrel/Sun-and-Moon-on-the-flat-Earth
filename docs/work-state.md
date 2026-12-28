# Nap és Hold a földkorongon – munkállapot

Állapot 2026-12-27: a helyi alkalmazás megvalósult és felhasználói tesztelésre elérhető. A korong eredeti működését a felhasználó jónak jelezte; a később kért Hold- és képernyőtérbeli pontozás vizuális megítélése még felhasználói visszajelzésre vár. A projekt gyökere nem Git-repó.

A Stellarium/ERFA számításból Emscripten 7.0.5 eszközzel önálló `src/astronomy/solar.wasm` készült; az adapter Nap és Hold topocentrikus irányát is visszaadja. A `scripts/build-solar.sh` újrafordítja, aktivált Emscripten környezetben. A csomag ideiglenes eszközei: `/private/tmp/real-sun-emsdk`, Skyfield: `/private/tmp/real-sun-skyfield`; ezek nem tartós függőségek a futtatáshoz.

Ellenőrzés: `node --test tests/*.test.mjs` öt teszt sikeres, a Hold hat Skyfield DE421 referencián 5 ívmásodpercen belüli. A böngészős strukturált vizsgálat szerint a 2024-06-21 00:00 UTC Budapest Napja horizont alatt narancssárga képernyőtérben pontozott, a Hold horizont felett kék folytonos; az időcsúszka +24 órára lépett és középre tért. Böngészőkonzolban nem volt hiba vagy figyelmeztetés. Ezek a tényleges megjelenés olvashatóságát nem bizonyítják.

Korlátok: a földtextúra eredete/licence és tényleges orientációja nem igazolt; a fénytörés kikapcsolt, a történelmi UTC és a jövőbeli földforgás bizonytalansága az irányszámítást befolyásolja. Publikálás előtt a licencek és a textúra jogállása ellenőrizendő. Következő: a felhasználó vizsgálja meg több nézőpontból a pontok elkülönülését és a Nap/Hold nyilak használhatóságát; hibajelzés esetén annak megfelelően folytatandó.

## Kelet–nyugati tükröződés javítása

A felhasználó jelezte a textúra, a városok és az égitestirányok közös tükröződését. Az eredeti tervben és megvalósításban a síkbeli X előjele miatt a helyi kelet–észak–fel bázis balkezes volt. A `src/projection.mjs` X előjele és a helyi keletvektor, valamint a `src/app.js` inverz textúramintavételezésének hosszúsági előjele javult; a terv érintett képletei és a topológia is frissültek. Hat Node-teszt sikeres, köztük a kelet × észak = fel és a vetületi irányok regressziós tesztje. A böngésző diagnosztikája Budapest X koordinátáját negatívnak, Londonét pozitívnak mutatja, konzolhiba nélkül. A tényleges textúra és nyíl tájolásának vizuális visszaigazolása a felhasználóra vár.

## Égitestgömbök – folyamatban

A felhasználó minden irányvonalhoz 1/3 korongsugár magasságú Nap/Hold gömböt és város felé forduló Hold-textúrát kért, ideiglenes Shift+bal/jobb kalibrációval. A `moon-texture.jpg` 1024×512. Elkészült az előremenő sugár célmagasság-metszése (`src/sphere-placement.mjs`), a lokális város felé fordítás (`src/moon-orientation.mjs`), a gömbök, az 1°-os billentyűs és gombos kalibráció és a gömb-hover; a kilenc Node-teszt sikeres. A böngészőben egy gömb középpontjának Y koordinátája 0,6666667 volt 2-es korongsugár mellett, a kalibráció 0°→1°→0° változott és a Nap- és Hold-gömb hover a megfelelő város és égitest adatait adta, konzolhiba nélkül.

Nyitott döntés: a horizont alatt álló égitesthez a várostól induló előremenő sugár nem metszi a korong fölötti síkot. A felhasználótól aszinkron kérdésben választ kértünk (lent tükrös mélység / fent az ellentétes irányban / gömb elrejtése). Jelenleg kizárólag a pozitív magasságú sugárhoz jelenik meg gömb, mert a függő döntést még nem kaptuk meg; ez nem tekinthető a feladat végleges lezárásának. A horizont közelében az ideiglenes 10 korongsugár távolságkorlát elrejti a gömböt, mert a metszés a végtelenbe tart. A Hold textúrahelyes eltolása felhasználói vizuális kalibrációra vár; a modell város felé fordítása önmagában nem számolja a valódi librációt/fázist. A felhasználói döntés után a teljes viselkedést, dokumentációt és teszteket véglegesíteni kell.

A felhasználó által meghatározott Hold-textúraeltolás −66°. A `MOON_CALIBRATION_ENABLED` kapcsoló alapértéke false: a kalibrációs kijelzés és a vezérlők rejtettek, a billentyűparancs inaktív. A horizont alatti gömbökre feltett korábbi kérdésre még nem érkezett válasz.

A felhasználó módosította a gömbközéppont célmagasságát: a korongsugár egyharmada helyett egynegyed. A horizont alatti viselkedésre feltett kérdésre még nincs válasz.

A felület 37 külön nyelvi szótárt kapott, automatikus böngészőnyelv-felismeréssel és angol fallbackkel; a nyelvválasztó a panel jobb felső sarkában van. A szótárak gépi fordítással készültek és emberi nyelvi ellenőrzésre szorulnak. 11 Node-teszt sikeres; a böngészőben angolról magyarra váltás működött.

A Holdak saját helyi Nap-irány szerinti diffúz megvilágítást és mélységtesztet kaptak. A gömbök középpontját a korong középpontjától 3D-ben mért sugár korlátozza; a nyílon maradnak, így a horizont közelében az R/4 célmagasság szükség szerint csökken. A horizont alatti eset továbbra is rejtett, a korábbi kérdésre nincs döntés. 12 teszt sikeres; a böngésző diagnosztikájában 28 látható gömb legnagyobb középponttávolsága 2,0000000000000004 volt R=2 mellett, konzolhiba nélkül. A megvilágítás és takarás vizuális ellenőrzése felhasználói feladat.

A földtextúra az aktuális Nap-vektorból számított gömbi felületi normál és beesési szög szerint megvilágított; az éjszakai ambient komponens 0,24. A Föld-középpontú irányt egy megfigyelő topocentrikus vektora közelíti, így kis parallaktikus eltérés marad. 14 Node-teszt sikeres, a böngésző diagnosztikája ready állapotot és hibamentes konzolt mutatott. A megvilágítás vizuális megítélése a felhasználóra vár.

A korong shaderében a geometriai 0° napmagasságú terminátor és a szemléltető −6°/+6° határok megjelentek. A hoverelt város mindkét látható égitestgömbje fehér körvonalat kap; a rejtett horizont alatti gömb továbbra sem látható. 14 Node-teszt sikeres; Sydney esetén a böngésző diagnosztikája a hover után mindkét gömb kiemelését true értékkel jelezte, a konzol nem adott hibát vagy figyelmeztetést. A vonalak és körvonalak vizuális megítélése a felhasználóra vár.

A nappali fényelés helyét az earth_bluemarble.jpg és az earth-night-texture.jpg azonos UV-vetületű keverése váltotta fel: a sima átmenet −6° és +6° napmagasság között történik. 14 Node-teszt sikeres, a böngésző ready állapotot és hibamentes konzolt mutatott. A két kép földrajzi illeszkedése és az átmenet látványa felhasználói ellenőrzésre vár; az éjszakai kép licencét publikálás előtt tisztázni kell.

## Stellarium-függőség leválasztása

Az alkalmazás futásideje a Stellarium/ERFA WASM helyett a helyben vendorizált, MIT-licencű Astronomy Engine 2.1.19 csomagot használja a `src/astronomy/direction.mjs` adapteren keresztül. A régi C-források és WASM a projekten kívüli `/private/tmp/real-sun-retired-stellarium/` könyvtárba kerültek; a régi Stellarium segédkönyvtár helyben megmaradt, de `.gitignore` kizárja. A `LICENSE` MIT, a külső MIT-licencek, a GeoNames CC BY követelményei és a textúrák eredetének ellenőrzése külön kezelendő. A projekt még nem lett commitolva vagy feltöltve.

A 16 automatizált teszt sikeres. A 80 pontos 2000–2035-ös Skyfield/DE421 referenciahalmazon a régi/új maximális Nap-hiba 9,11/9,62, Hold-hiba 12,28/10,54 ívmásodperc volt. A 81 pontos 1900–2100 Skyfield/DE440s-mintán a referenciahibához képesti legnagyobb többlet Napnál 1,55, Holdnál 6,39 ívmásodperc. A korai és távoli időpontokban az időskála- és földforgásmodellek különbsége sokkal nagyobb lehet: az 1900-as mintán a különbség több száz ívmásodperc. A referenciaminták nem bizonyítanak minden időpontra érvényes maximális hibát. A böngésző diagnosztikája Budapest 2024-06-21 12:00 UTC esetén mindkét irányt megadta, a státusz ready volt és nem volt konzolhiba. A megjelenés felhasználói vizuális ellenőrzése továbbra is szükséges.

## Korong–gömb átmenet – folyamatban

A felhasználó 3 másodperces, kétirányú animációt, gömbi megjelenítést és fizikailag arányos Nap/Hold pozíciókat kért. Az alkalmazás jelenlegi forgó korongja, a nyilak, a textúrashader, a hover, a kamerahatár és az időfüggő Nap/Hold koordináták mind érintettek. A legfontosabb nyitott kérdés a lépték: a Nap megközelítőleg 23 500, a Hold 60 földsugárnyira van; az összes objektum valós léptékben egy képkivágásban csak nagyon apró Földdel látszik. A felhasználó válaszára váró kérdés: Föld-közeli nézet távoli jelölésekkel / teljes fizikai lépték / szemléltető távolságtömörítés. A döntés elengedhetetlen a kamera, az objektumok és az átmenet végleges viselkedéséhez.

Független előkészítés: `src/morph.mjs` az eredeti vetület és a +Y északi pólusú gömb közti folytonos pont- és irány-interpolációt valósítja meg; a végpontokat és folytonosságot `tests/morph.test.mjs` ellenőrzi. Az Astronomy Engine adapter a topocentrikus égitesttávolságot AU egységben is visszaadja. 19 Node-teszt sikeres. Az új függvények még nincsenek az alkalmazásba bekötve; átkapcsolás és animáció még nem készült. A gömbi közös égitestpozícióhoz, a megfigyelő ellipszoidos helyzetéhez, az occlusionhöz, a day/night shaderhez és a méretarányokhoz további implementáció és teljes körű ellenőrzés szükséges. A vizuális átmenetet a felhasználónak kell majd ellenőriznie.

A felhasználó a Föld-közeli nézetet és külön égitestjelölőket választotta. A `shape-toggle` három másodperc alatt oda-vissza animálja a poláris hálót és a városok/irányok helyzetét. A gömbi jelölők képernyőn látható, szemléltető helyet kapnak, és a számított AU-távolságot mutatják. A gömb tökéletes gömb, míg a csillagászati megfigyelő ellipszoidos: a helyi irányok kiterjesztése közel egy pontba fut, de nem pontosan. Strukturált böngészőellenőrzéssel a morph értéke oda 1-re, vissza 0-ra jutott, konzolhiba nélkül. A háromdimenziós látvány és a jelölők helyzete felhasználói tesztelésre vár.

A felhasználó kérésére az átmenet alatt az égitestgömbök várostól mért távolsága a korongnézeti érték és az Astronomy Engine topocentrikus AU-távolsága között változik. A gömbi végállapotban a Nap és Hold mérete is a földsugárhoz viszonyított méretre vált; a Föld-közeli kamera miatt a távoli objektumokat továbbra is külön jelölők képviselik. A nyílhossz 0,4-ről 1,6-ra nő (D=2). 21 Node-teszt sikeres; a böngésző budapesti diagnosztikájában a gömbi állapotban a Nap 46133,69, a Hold 114,30 jelenetegységre, a nyílhossz 1,6 volt, majd visszaváltáskor morph=0 és nyílhossz=0,4; konzolhiba nem volt. A vizuális átmenet felhasználói tesztelésre vár.

A kamera dőlési határa a korongnézeti 1,48 radiánról a gömbnézeti π−0,08 radiánig, a vágósík 100-ról 100000 jelenetegységre interpolálódik. Gömbből visszatérve az OrbitControls a koronghatárba mozgatja a kamerát. A shader a textúravarratnál az UV analitikus deriváltjaival választ mip-szintet; a Nap gömbje is részt vesz a mélységtesztben. 22 Node-teszt sikeres. A böngészős diagnosztikában gömbnézetben 3,06159 radiánig fordult a kamera, vágósíkja 100000 volt, visszaváltás után a határ és kameraszög 1,48, a vágósík 100 lett; konzolhiba nélkül. A szürke vonal eltűnése és a távoli Nap/Hold takarása vizuális felhasználói tesztelésre vár.

## Radiális felgömbölyítés – lezárva, vizuális visszajelzésre vár

A korong meridiánjai körívekké hajlanak; a shader és a városok pozíciója azonos képletet használ, a lokális iránykeret a felület érintőihez igazodik. A 25 Node-teszt sikeres, köztük a köztes körívek, a helyi bázis és a végállapotok ellenőrzése. A böngésző diagnosztikájában az átmenet oda és vissza elérte a végállapotot; a vizuális megítélés a felhasználóra vár.

## Korong-hover és pályagörbék

A kalibrált dollyFlatEarth érték 0.6. A városi nyíl vagy gömb hover két 48 órás, negyedóránként mintavételezett pályát rajzol, egyórás végfakulással. A szabad korongpontra mutatás inverz vetülettel átmeneti megfigyelőt hoz létre; az explicit városi hover elsőbbséget élvez. A horizont alatti pályaszakasz a korong alatt folytatódik, és takarásban lehet. A 26 Node-teszt sikeres; a böngésző diagnosztikája városi és szabad ponton is két pályát jelzett. A vizuális megjelenés felhasználói ellenőrzésre vár.

## Érintéses vezérlés – felhasználói tesztelésre vár

A fiók fogantyúja érintéssel húzható és félútnál a közelebbi állapotba pattan. A canvas kétujjas mozgása az elmozdulás alapján időeltolás vagy pinch; a hüvelykujj-zóna melletti másik ujj hoverként működik. A 31 Node-teszt sikeres; a böngésző ready állapota és a két zóna DOM-jelenléte ellenőrzött. Valódi iPad-érintés, gesztusütközés és vizuális megítélés még nem ellenőrzött.
