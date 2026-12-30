/** All UI styling. --u is one design pixel at 1280×720. */
const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .9 0 0 0 0 .8 0 0 0 0 .65 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E")`;

export const CSS = `
#ui{--u:min(.078125vw,.138889vh);--ink:#0c090d;--vellum:#eadfc4;--dim:#a8997d;--copper:#c4834d;--copper2:#eab27a;--rubric:#d0432c;--verd:#62bca8;--lapis:#86a8e8;--gold:#f0c566;
  --serif:"Iowan Old Style","Palatino Nova","Palatino Linotype",Palatino,"Book Antiqua",Cambria,Georgia,serif;
  --mono:ui-monospace,"SF Mono","Cascadia Mono",Menlo,Consolas,"Courier New",monospace;
  color:var(--vellum);font:calc(var(--u)*16) var(--serif);user-select:none;-webkit-user-select:none;overflow:hidden;z-index:5;font-variant-numeric:lining-nums tabular-nums}
:where(#ui *){box-sizing:border-box;margin:0;padding:0}
:where(#ui) :where(svg){display:block;overflow:visible;fill:none}
#ui kbd{display:inline-block;font:600 calc(var(--u)*11)/1.7 var(--mono);letter-spacing:.04em;color:var(--vellum);border:1px solid rgba(234,178,122,.55);border-bottom-width:2px;border-radius:calc(var(--u)*2);padding:0 calc(var(--u)*6);background:rgba(12,9,13,.7);white-space:nowrap}

/* lettering */
#ui .lt{width:auto;max-width:100%}
#ui .lt .b{fill:var(--vellum);stroke:none}
#ui .lt .il{fill:none;stroke:rgba(60,28,18,.62);stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}

/* flourish + rosette */
#ui .flourish{width:calc(var(--u)*420);height:auto;stroke:var(--copper);stroke-width:1.3;vector-effect:non-scaling-stroke}
#ui .flourish path{vector-effect:non-scaling-stroke}
#ui .flourish .thin{stroke-width:.7;opacity:.7}
#ui .flourish .dot{fill:var(--copper2);stroke:none}
#ui .rosette{stroke:var(--copper);stroke-width:.6;opacity:.5}
#ui .rosette path,#ui .rosette circle{vector-effect:non-scaling-stroke}
#ui .rosette circle{fill:var(--ink)}
#ui .rosette circle.o{fill:none;stroke-dasharray:2 4}

.layer{position:absolute;inset:0;transition:opacity .5s}
.layer.off{opacity:0;visibility:hidden;transition:opacity .4s,visibility 0s .4s}
.layer.faded{opacity:.25}
/* keep HUD within a 21:9 frame on ultrawide */
.frame{position:absolute;top:0;bottom:0;left:50%;width:min(100%,215vh);transform:translateX(-50%)}

/* ── vitals */
.vitals{position:absolute;left:calc(var(--u)*30);bottom:calc(var(--u)*28);display:grid;grid-template-columns:auto auto;gap:calc(var(--u)*6) calc(var(--u)*12);filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*3) #000)}
.flasks{grid-column:2;display:flex;gap:calc(var(--u)*5);padding-left:calc(var(--u)*76);order:2}
.flasknote{order:3;grid-column:1;display:none}
.bars{grid-column:1/3;order:1;display:flex;flex-direction:column;gap:calc(var(--u)*7)}
#ui .vial{width:calc(var(--u)*17);height:calc(var(--u)*29)}
#ui .vial .glass{stroke:var(--copper2);stroke-width:1.5}
#ui .vial .liq{fill:var(--rubric);transition:opacity .3s,transform .3s}
#ui .vial.empty .liq{opacity:0;transform:translateY(calc(var(--u)*6))}
#ui .vial.empty .glass{stroke:#6b5a4a}
.flasks.deny{animation:deny .4s}
@keyframes deny{20%,60%{translate:calc(var(--u)*-5) 0}40%,80%{translate:calc(var(--u)*5) 0}}
.meter{display:flex;align-items:center;gap:calc(var(--u)*10)}
.mlabel{width:calc(var(--u)*66);text-align:right;font:600 calc(var(--u)*10) var(--mono);letter-spacing:.18em;color:var(--dim);text-shadow:0 1px 3px #000}
.mnum{font:calc(var(--u)*11) var(--mono);color:var(--vellum);opacity:.8;min-width:3ch;text-shadow:0 1px 3px #000}
.track{position:relative;background:rgba(10,7,11,.72);border:1px solid rgba(196,131,77,.6);--at:100%}
.track::before{content:'';position:absolute;left:0;right:0;top:100%;height:calc(var(--u)*4);margin-top:1px;background:repeating-linear-gradient(90deg,rgba(196,131,77,.65) 0 1px,transparent 1px 10%)}
.track::after{content:'';position:absolute;left:var(--at);top:calc(var(--u)*-3);bottom:calc(var(--u)*-3);width:max(1px,calc(var(--u)*1.5));background:var(--vellum)}
.track i{position:absolute;inset:calc(var(--u)*2);transform-origin:left}
.track .ghost{background:#f4e3bb;opacity:.75}
.hp .track{width:calc(var(--u)*290);height:calc(var(--u)*15)}
.hp .fill{background:linear-gradient(#e2553a,#a22b1d 60%,#7d1f17)}
.st .track{width:calc(var(--u)*230);height:calc(var(--u)*9)}
.st .fill{background:linear-gradient(#8ddcc6,#3c8d7d)}
.st .ghost{opacity:.25}
.st.spent .fill{background:#7a6a55}
.st.spent .track{border-color:var(--rubric);animation:pulse .5s infinite alternate}
.st.spent .mlabel{color:var(--rubric)}
.st.deny{animation:deny .35s}
@keyframes pulse{to{box-shadow:0 0 calc(var(--u)*12) var(--rubric)}}
.lowhp{position:absolute;inset:0;opacity:0;transition:opacity .6s;background:radial-gradient(ellipse at center,transparent 48%,rgba(110,8,6,.34) 76%,rgba(60,0,4,.8) 100%)}
.hud.danger .lowhp{opacity:1;animation:heart 1.3s infinite}
@keyframes heart{0%,100%{opacity:.55}12%{opacity:1}28%{opacity:.6}40%{opacity:.9}}
.hud.danger .hp .track{border-color:var(--rubric);box-shadow:0 0 calc(var(--u)*10) rgba(208,67,44,.7)}

/* ── prompt */
.prompt{position:absolute;right:calc(var(--u)*30);bottom:calc(var(--u)*28);width:calc(var(--u)*206);filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*3) #000)}
.phead{display:flex;justify-content:space-between;font:600 calc(var(--u)*10) var(--mono);letter-spacing:.18em;color:var(--dim);margin-bottom:calc(var(--u)*4)}
.phead b{color:var(--vellum);letter-spacing:0}
#ui .prompt svg{width:100%;height:auto}
.prompt .axis,.prompt .ticks{stroke:var(--copper);stroke-width:1;opacity:.8}
.prompt .ghost{stroke:var(--dim);stroke-width:1;stroke-dasharray:2 4;opacity:.7}
.prompt .line{stroke:var(--copper2);stroke-width:2.6}
.prompt .area{fill:rgba(234,140,80,.28)}
#ui .prompt .tip{fill:var(--vellum)}
.pready{position:absolute;left:calc(var(--u)*12);top:calc(var(--u)*24);font:italic calc(var(--u)*17) var(--serif);color:var(--gold);opacity:0;translate:0 calc(var(--u)*6);transition:.35s;text-shadow:0 0 calc(var(--u)*10) #000}
.prompt.full .pready{opacity:1;translate:0 0}
.prompt.full .line{stroke:var(--gold);stroke-width:3.4;animation:glow .7s infinite alternate}
.prompt.full .area{fill:rgba(240,197,102,.45)}
@keyframes glow{to{filter:drop-shadow(0 0 5px var(--gold))}}

/* ── guard posture */
.guard{position:absolute;left:50%;top:67%;width:calc(var(--u)*220);height:calc(var(--u)*12);transform:translateX(-50%);opacity:0;transition:opacity .25s}
.guard.on{opacity:1}
.guard i{position:absolute;top:calc(var(--u)*4);height:calc(var(--u)*4);width:50%;background:linear-gradient(90deg,var(--gold),var(--copper))}
.guard .l{left:0;transform-origin:left;clip-path:polygon(0 0,100% 25%,100% 75%,0 100%)}
.guard .r{right:0;transform-origin:right;background:linear-gradient(-90deg,var(--gold),var(--copper));clip-path:polygon(100% 0,0 25%,0 75%,100% 100%)}
.guard .mid{left:calc(50% - 1px);width:2px;top:0;height:100%;background:var(--vellum)}
.guard::before,.guard::after{content:'';position:absolute;top:0;bottom:0;width:calc(var(--u)*5);border:1px solid var(--copper)}
.guard::before{left:calc(var(--u)*-3);border-right:0}.guard::after{right:calc(var(--u)*-3);border-left:0}
.guard span{position:absolute;top:100%;left:0;right:0;text-align:center;font:600 calc(var(--u)*9) var(--mono);letter-spacing:.3em;color:var(--dim);margin-top:calc(var(--u)*3)}
.guard.hot i{background:var(--rubric)}.guard.hot span{color:var(--rubric)}

/* ── hints */
.hints{position:absolute;right:calc(var(--u)*30);bottom:calc(var(--u)*128);display:flex;flex-direction:column;align-items:flex-end;gap:calc(var(--u)*5)}
.hint{display:flex;gap:calc(var(--u)*9);align-items:center;font:italic calc(var(--u)*13) var(--serif);color:var(--vellum);text-shadow:0 1px 3px #000,0 0 8px #000;transition:opacity 1.2s,translate 1.2s;opacity:.85}
.hint.used{opacity:0;translate:calc(var(--u)*24) 0}

/* ── marginal notes: left margin, clear of both fighters and the subtitles */
.note{position:absolute;left:calc(var(--u)*30);top:50%;width:calc(var(--u)*250);padding:calc(var(--u)*8) calc(var(--u)*12) calc(var(--u)*9) calc(var(--u)*14);border-left:max(2px,calc(var(--u)*2)) solid var(--copper);background:linear-gradient(90deg,rgba(10,7,11,.86),rgba(10,7,11,.62) 75%,transparent);opacity:0;translate:calc(var(--u)*-14) 0;transition:opacity .3s,translate .3s}
.note.on{opacity:1;translate:0 0}
.note p{font:italic calc(var(--u)*17)/1.3 var(--serif);text-wrap:balance;text-shadow:0 1px 3px #000}
#ui .note kbd{margin-top:calc(var(--u)*5);font-size:calc(var(--u)*12)}
#ui .note kbd:empty{display:none}
.note.danger{border-color:var(--rubric)}
.note.danger p::before{content:'';display:inline-block;width:calc(var(--u)*9);height:calc(var(--u)*9);rotate:45deg;background:var(--rubric);box-shadow:0 0 calc(var(--u)*8) var(--rubric);margin-right:calc(var(--u)*9)}

/* ── boss card */
.boss .card{position:absolute;left:50%;top:calc(var(--u)*18);width:calc(var(--u)*640);transform:translateX(-50%)}
.boss .card::before{content:'';position:absolute;inset:calc(var(--u)*-18) calc(var(--u)*-90) calc(var(--u)*-12);background:radial-gradient(closest-side,rgba(8,5,10,.72),transparent);z-index:-1}
.card.enter{animation:drop 1.2s cubic-bezier(.2,.7,.2,1)}
@keyframes drop{from{opacity:0;translate:0 calc(var(--u)*-14)}}
.bhead{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:calc(var(--u)*12);margin-bottom:calc(var(--u)*6)}
.bname{text-align:center;text-shadow:0 2px 6px #000,0 0 2px #000}
.bname h2{font:400 calc(var(--u)*22)/1.1 var(--serif);letter-spacing:.14em;font-variant:small-caps;white-space:nowrap}
.bname em{display:block;font-size:calc(var(--u)*13);color:var(--copper2)}
.phases{display:flex;gap:calc(var(--u)*5);padding-bottom:calc(var(--u)*2)}
.phases i{font:calc(var(--u)*10)/1 var(--serif);width:calc(var(--u)*19);height:calc(var(--u)*19);display:grid;place-items:center;border:1px solid rgba(196,131,77,.5);rotate:45deg;color:var(--dim);background:rgba(10,7,11,.7)}
.phases i::first-line{letter-spacing:0}
.phases i{margin-right:calc(var(--u)*5);font-style:normal}
.phases i.now{background:var(--copper);color:var(--ink);border-color:var(--copper2);box-shadow:0 0 calc(var(--u)*9) var(--copper)}
.phases i.done{color:#6b5a4a;text-decoration:line-through}
.loss{justify-self:end;font:calc(var(--u)*11) var(--mono);color:var(--dim);text-shadow:0 1px 3px #000}
.loss b{color:var(--vellum);font-weight:400}
.bhp{gap:0}.bhp .mlabel,.bhp .mnum{display:none}
.bhp .track{width:100%;height:calc(var(--u)*13)}
.bhp .fill{background:linear-gradient(#cf4a33,#8d2419 70%,#6a1a15)}
.dmg{position:absolute;right:0;top:100%;margin-top:calc(var(--u)*-16);font:700 calc(var(--u)*15) var(--mono);color:#ffe9bd;text-shadow:0 0 4px #000,0 2px 4px #000;opacity:0;transition:opacity .4s}
.dmg.on{opacity:1}
.dmg.tick{animation:tick .25s}
@keyframes tick{from{scale:1.35}}
.coh{display:flex;align-items:center;gap:calc(var(--u)*9);margin:calc(var(--u)*8) auto 0;width:74%}
.coh span{font:600 calc(var(--u)*9) var(--mono);letter-spacing:.2em;color:var(--dim);text-shadow:0 1px 3px #000}
#ui .coh svg{flex:1;height:calc(var(--u)*14)}
.coh b{font:400 calc(var(--u)*11) var(--mono);min-width:3ch;color:var(--lapis);text-shadow:0 1px 3px #000}
.coh .base{stroke:rgba(134,168,232,.25);stroke-width:1;vector-effect:non-scaling-stroke}
.coh .wave{stroke:var(--lapis);stroke-width:1.6;vector-effect:non-scaling-stroke;stroke-linejoin:bevel}
.coh.low .wave{stroke:var(--gold)}.coh.low b{color:var(--gold)}
.breaknote{position:absolute;left:0;right:0;top:100%;text-align:center;font:italic calc(var(--u)*17) var(--serif);color:var(--gold);letter-spacing:.2em;opacity:0;margin-top:calc(var(--u)*2);text-shadow:0 0 8px #000}
.breaknote.show{animation:note 3.6s forwards}
@keyframes note{0%{opacity:0;letter-spacing:.9em}12%{opacity:1;letter-spacing:.25em}80%{opacity:1}100%{opacity:0}}
.card.broke{animation:broke .6s}
@keyframes broke{10%{translate:-52% 3px;filter:brightness(2.4)}25%{translate:-48% -3px}40%{translate:-51% 1px}60%{translate:-49.5% 0}}
.card.broke{animation-name:shake}
@keyframes shake{10%{margin-left:-9px;filter:brightness(2.4)}25%{margin-left:8px}40%{margin-left:-5px}60%{margin-left:3px}80%{margin-left:-1px}}
.card.isbroken .bhp .track{border-color:var(--gold);box-shadow:0 0 calc(var(--u)*14) var(--gold)}

/* ── lock + interpret */
.lockdot{position:absolute;left:0;top:0;opacity:0;width:0;height:0}
.lockdot.on{opacity:.95}
#ui .lockdot svg{position:absolute;width:calc(var(--u)*30);height:calc(var(--u)*30);left:calc(var(--u)*-15);top:calc(var(--u)*-15);animation:spin 9s linear infinite;filter:drop-shadow(0 0 3px #000)}
.lockdot circle{fill:var(--vellum)}.lockdot path{fill:var(--copper2)}
@keyframes spin{to{rotate:360deg}}
.interpret{position:absolute;left:calc(50% + var(--u)*190);top:58%;translate:-50% -50%;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*4);opacity:0;scale:1.5;transition:.3s}
.interpret.on{opacity:1;scale:1}
#ui .interpret svg{position:absolute;width:calc(var(--u)*92);height:calc(var(--u)*92);top:calc(var(--u)*-32);stroke:var(--gold);stroke-width:1.4;animation:spin 6s linear infinite}
.interpret svg .o{stroke-dasharray:3 6}
#ui .interpret kbd{font-size:calc(var(--u)*17);border-color:var(--gold);padding:0 calc(var(--u)*10);position:relative}
.interpret span{font:italic calc(var(--u)*24) var(--serif);color:var(--gold);letter-spacing:.12em;text-shadow:0 0 10px #000,0 2px 4px #000;position:relative;top:calc(var(--u)*22)}

/* ── letterbox, subtitles, skip */
.letterbox i{position:absolute;left:0;right:0;height:10.5%;background:#050305;transition:transform .9s cubic-bezier(.6,0,.2,1)}
.letterbox i::after{content:'';position:absolute;left:4%;right:4%;height:1px;background:linear-gradient(90deg,transparent,rgba(196,131,77,.7),transparent)}
.letterbox i:first-child{top:0;transform:translateY(-101%)}.letterbox i:first-child::after{bottom:calc(var(--u)*5)}
.letterbox i:last-child{bottom:0;transform:translateY(101%)}.letterbox i:last-child::after{top:calc(var(--u)*5)}
.letterbox.on i{transform:none}
/* in the fight: one small block under the player's feet, between the vials and the prompt */
.subs{position:absolute;left:50%;translate:-50% 0;bottom:1.8%;width:max-content;max-width:calc(var(--u)*410);text-align:center;opacity:0;transition:opacity .3s,bottom .9s;text-shadow:0 1px 2px #000,0 0 6px #000,0 0 14px #000;z-index:2}
.subs.on{opacity:1}
.subs b{display:block;font:400 calc(var(--u)*12.5) var(--serif);font-variant:small-caps;letter-spacing:.18em;color:#f08a68;margin-bottom:calc(var(--u)*2)}
.subs p{font-size:calc(var(--u)*16);line-height:1.25;text-wrap:balance}
.subs.narr p{font-style:italic}
.subs.boxed{bottom:2.2%;max-width:min(calc(var(--u)*760),90%)}
.subs.boxed b{font-size:calc(var(--u)*15)}
.subs.boxed p{font-size:calc(var(--u)*18);line-height:1.25}
.skip{position:absolute;right:calc(var(--u)*28);top:calc(var(--u)*26);display:flex;align-items:center;gap:calc(var(--u)*8);font:italic calc(var(--u)*13) var(--serif);color:var(--dim);opacity:0;transition:opacity .4s;z-index:8}
.skip.on{opacity:.45}.skip.on.bright{opacity:1}
#ui .skip svg{width:calc(var(--u)*22);height:calc(var(--u)*22);rotate:-90deg}
.skip circle{stroke:rgba(196,131,77,.4);stroke-width:2}.skip circle.p{stroke:var(--vellum);stroke-width:3;stroke-dasharray:0 100}

/* ── banners */
.btip{max-width:min(calc(var(--u)*640),82%);margin-top:calc(var(--u)*18);padding-top:calc(var(--u)*9);border-top:1px solid rgba(196,131,77,.5);font:italic calc(var(--u)*14)/1.4 var(--serif);color:var(--vellum);opacity:.85;text-wrap:balance;text-shadow:0 1px 4px #000,0 0 3px #000;animation:tipin 1.6s both}
@keyframes tipin{0%,40%{opacity:0}}
.banners{position:absolute;inset:0;z-index:3}
.banner{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*16);text-align:center;animation:bfade var(--life) both}
@keyframes bfade{0%{opacity:0}6%{opacity:1}88%{opacity:1}100%{opacity:0}}
.veil{position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 80% 55% at 50% 50%,rgba(8,4,8,.9),rgba(8,4,8,.55) 60%,rgba(8,4,8,.25))}
.bt{position:relative;display:flex;justify-content:center;max-width:90%;filter:drop-shadow(0 calc(var(--u)*3) 0 rgba(0,0,0,.65)) drop-shadow(0 0 calc(var(--u)*18) rgba(0,0,0,.8))}
.bt .gl{animation:inkin 1.5s calc(var(--i)*.09s + .15s) both cubic-bezier(.2,.6,.2,1)}
@keyframes inkin{from{opacity:0;translate:0 14px;filter:blur(7px)}}
.bsub{font:italic calc(var(--u)*21) var(--serif);max-width:min(calc(var(--u)*720),86%);text-wrap:balance;text-shadow:0 2px 6px #000,0 0 3px #000;animation:late 2.4s both}
.bmono{font:calc(var(--u)*11) var(--mono);letter-spacing:.28em;text-transform:uppercase;color:var(--copper2);text-shadow:0 1px 4px #000;animation:late 3s both}
@keyframes late{0%,45%{opacity:0}}
.death .bt .lt{height:calc(var(--u)*128);max-width:calc(var(--u)*1000)}
#ui .death .lt .b{fill:var(--rubric)}
#ui .death .lt .il{stroke:rgba(255,205,170,.55)}
.death .strike{position:absolute;left:-6%;right:-6%;top:53%;height:calc(var(--u)*3);background:var(--vellum);box-shadow:0 0 calc(var(--u)*8) #000;transform-origin:left;animation:strike 1s 2.3s both cubic-bezier(.7,0,.2,1)}
@keyframes strike{from{transform:scaleX(0)}}
.victory .bt .lt{height:calc(var(--u)*88);max-width:calc(var(--u)*1120)}
#ui .victory .lt .b{fill:var(--gold)}
.victory .veil{background:radial-gradient(ellipse 80% 60% at 50% 50%,rgba(34,20,6,.9),rgba(14,8,6,.6) 60%,rgba(10,6,6,.2))}
#ui .victory .sun{position:absolute;width:calc(var(--u)*660);height:calc(var(--u)*660);left:50%;top:50%;margin:calc(var(--u)*-330);z-index:-1;stroke:var(--gold);opacity:.22;animation:spin 80s linear infinite}
.victory .sun circle{fill:none}
#ui .vloss{width:calc(var(--u)*520);height:calc(var(--u)*56);stroke:var(--gold);stroke-width:1.5}
.vloss path{stroke-dasharray:100;animation:draw 3.5s 1s both}
@keyframes draw{from{stroke-dashoffset:100}}
.checkpoint{justify-content:flex-start;padding-top:23vh;gap:calc(var(--u)*9)}
.checkpoint::before{content:'';position:absolute;left:0;right:0;top:19vh;height:calc(var(--u)*170);background:linear-gradient(transparent,rgba(8,5,10,.75) 30%,rgba(8,5,10,.75) 70%,transparent);z-index:-1}
.checkpoint .bt .lt{height:calc(var(--u)*42)}
.checkpoint .prog{width:calc(var(--u)*340);height:calc(var(--u)*3);background:rgba(196,131,77,.3)}
.checkpoint .prog i{display:block;height:100%;background:var(--verd);transform-origin:left;animation:strike 1.6s .3s both}
.checkpoint .bsub{font-size:calc(var(--u)*17)}
.phase{justify-content:flex-end;align-items:flex-start;text-align:left;padding:0 8% 19vh;gap:calc(var(--u)*8)}
.phase::before{content:'';position:absolute;left:0;bottom:0;width:80%;height:65%;background:radial-gradient(ellipse at 0% 80%,rgba(8,5,10,.85),transparent 68%);z-index:-1}
.phase .bt{justify-content:flex-start;max-width:100%}
.phase .bt .lt{height:calc(var(--u)*66);max-width:calc(var(--u)*900)}
.phase .bsub{font-size:calc(var(--u)*25);color:var(--copper2)}
.phase .flourish{animation:wipe 2s .4s both}
@keyframes wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 -5% 0 0)}}

/* ── menus */
.menus{position:absolute;inset:0;z-index:4}
.screen{position:absolute;inset:0;pointer-events:auto;cursor:default}
.screen.under{visibility:hidden}
.screen.title.under{visibility:visible}.screen.title.under>*:not(.scrim){visibility:hidden}
.item{cursor:pointer}
.mbtn{display:flex;align-items:center;gap:calc(var(--u)*12);font-size:calc(var(--u)*22);line-height:1.2;padding:calc(var(--u)*5) 0;color:#c9bca0;letter-spacing:.04em;transition:color .15s,translate .2s;text-shadow:0 2px 6px #000}
#ui .mani{width:calc(var(--u)*30);height:calc(var(--u)*15);fill:var(--copper2);opacity:0;translate:calc(var(--u)*-10) 0;transition:.18s;flex:none}
#ui .mani path{stroke:none}
.mbtn small{font:calc(var(--u)*10) var(--mono);color:var(--dim);letter-spacing:.1em}
.mbtn.focus{color:#fff6e0;translate:calc(var(--u)*5) 0}
.mbtn.focus .mani{opacity:1;translate:0 0}
.mbtn.focus span{background:linear-gradient(var(--rubric),var(--rubric)) 0 100%/100% max(1px,calc(var(--u)*1.5)) no-repeat}

.title .scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,4,9,.94) 0,rgba(7,4,9,.82) 30%,rgba(7,4,9,.25) 58%,transparent 75%),linear-gradient(transparent 70%,rgba(7,4,9,.7))}
.tcol{position:absolute;left:max(calc(var(--u)*76),calc(50% - 107.5vh + var(--u)*76));top:0;bottom:0;width:calc(var(--u)*540);display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
.tcol::before{content:'';position:absolute;left:calc(var(--u)*-30);top:7%;bottom:7%;width:calc(var(--u)*5);border-left:1px solid var(--copper);border-right:1px solid rgba(196,131,77,.45)}
.kicker{font:italic calc(var(--u)*18) var(--serif);color:var(--copper2);letter-spacing:.14em;margin-bottom:calc(var(--u)*14)}
.tcol h1{display:flex;flex-direction:column;gap:calc(var(--u)*6);filter:drop-shadow(0 calc(var(--u)*3) 0 rgba(0,0,0,.6))}
#ui .tcol .l1{height:calc(var(--u)*52);max-width:none;align-self:flex-start}
#ui .tcol .l2{height:calc(var(--u)*68);max-width:none;align-self:flex-start}
.tcol h1 .gl{animation:inkin 1.4s calc(var(--i)*.06s) both}
#ui .tcol .under{width:calc(var(--u)*500);margin:calc(var(--u)*6) 0 calc(var(--u)*20)}
.tcol nav{display:flex;flex-direction:column;min-height:calc(var(--u)*200)}
.title nav{display:none}.title.ready nav{display:flex;animation:drop .7s}
.press{position:absolute;bottom:25%;left:0;font:italic calc(var(--u)*20) var(--serif);letter-spacing:.24em;animation:breathe 1.6s infinite alternate ease-in-out}
.title.ready .press{display:none}
@keyframes breathe{from{opacity:.3}to{opacity:1}}
.margin{position:absolute;right:calc(var(--u)*24);top:calc(var(--u)*24);display:flex;flex-direction:column;align-items:flex-end;gap:calc(var(--u)*5);font:calc(var(--u)*10) var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--dim);border-right:1px solid var(--copper);padding-right:calc(var(--u)*10);text-shadow:0 1px 3px #000}
.navhelp{position:absolute;right:calc(var(--u)*24);bottom:calc(var(--u)*22);font:italic calc(var(--u)*12) var(--serif);color:var(--dim);display:none;text-shadow:0 1px 3px #000}
.title.ready .navhelp{display:block}
.navhelp kbd{margin:0 calc(var(--u)*3) 0 calc(var(--u)*10)}

.pause .scrim,.choice .scrim,.page .scrim{position:absolute;inset:0}
.pause .scrim{background:rgba(8,5,11,.72);backdrop-filter:blur(3px)}
.leaf{position:absolute;left:50%;top:50%;translate:-50% -50%;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*14);animation:drop .35s}
#ui .leaf .halo{position:absolute;width:calc(var(--u)*640);height:calc(var(--u)*640);left:50%;top:50%;margin:calc(var(--u)*-320);opacity:.13;z-index:-1}
.ph .lt{height:calc(var(--u)*54)}
.leaf nav{display:flex;flex-direction:column;align-items:center}
.leaf .mbtn{padding-right:calc(var(--u)*42)}
.stat{display:flex;gap:calc(var(--u)*20);font:calc(var(--u)*10) var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--dim);margin-top:calc(var(--u)*14);white-space:nowrap}

/* sheet pages */
.screen.page{background:rgba(7,4,9,.8)}
.sheet{position:absolute;left:50%;top:50%;translate:-50% -50%;width:calc(var(--u)*940);height:calc(var(--u)*628);display:flex;flex-direction:column;padding:calc(var(--u)*30) calc(var(--u)*48) calc(var(--u)*20);background:${grain},linear-gradient(160deg,#1b1419,#100c11 70%);border:1px solid var(--copper);box-shadow:0 0 0 calc(var(--u)*5) #100c11,0 0 0 calc(var(--u)*6) rgba(196,131,77,.5),0 calc(var(--u)*30) calc(var(--u)*80) #000;animation:sheet .3s}
@keyframes sheet{from{opacity:0;margin-top:calc(var(--u)*14)}}
#ui .sheet>.corner{position:absolute;width:calc(var(--u)*150);height:calc(var(--u)*150);right:calc(var(--u)*-40);top:calc(var(--u)*-40);opacity:.28}
.sheet header{display:flex;align-items:flex-end;gap:calc(var(--u)*18);margin-bottom:calc(var(--u)*16)}
.sheet h3{font:400 calc(var(--u)*34)/1 var(--serif);font-variant:small-caps;letter-spacing:.12em}
#ui .sheet header .flourish{width:calc(var(--u)*300)}
.folio{margin-left:auto;margin-right:calc(var(--u)*70);font:calc(var(--u)*10) var(--mono);letter-spacing:.2em;color:var(--dim);text-transform:uppercase}
.sheet .body{flex:1;min-height:0;display:flex;gap:calc(var(--u)*44)}
.sheet footer{display:flex;justify-content:center;margin-top:calc(var(--u)*6)}
.sheet footer .mbtn{font-size:calc(var(--u)*18);padding-right:calc(var(--u)*42)}
.col{flex:1;display:flex;flex-direction:column;gap:calc(var(--u)*3);min-width:0}
.col h4{font:italic 400 calc(var(--u)*16) var(--serif);color:var(--copper2);border-bottom:1px solid rgba(196,131,77,.4);padding-bottom:calc(var(--u)*2);margin:calc(var(--u)*13) 0 calc(var(--u)*7)}
.col h4:first-child{margin-top:0}
.row{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u)*10);padding:0 calc(var(--u)*8);height:calc(var(--u)*39);border:1px solid transparent;font-size:calc(var(--u)*15)}
.row.focus,.temp.focus{border-color:var(--copper2);background:rgba(196,131,77,.13)}
.ctl{display:flex;align-items:center;gap:calc(var(--u)*5)}
.slider{position:relative;width:calc(var(--u)*170);height:calc(var(--u)*20);cursor:ew-resize;touch-action:none;--f:50%}
.slider::before{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:var(--copper);box-shadow:0 calc(var(--u)*5) 0 -0.2px rgba(196,131,77,.15)}
.slider i{position:absolute;left:0;width:var(--f);top:calc(50% - var(--u)*2);height:calc(var(--u)*4);background:var(--copper)}
.slider b{position:absolute;left:var(--f);top:50%;width:calc(var(--u)*9);height:calc(var(--u)*9);translate:-50% -50%;rotate:45deg;background:var(--vellum)}
.ctl output{font:calc(var(--u)*11) var(--mono);min-width:5ch;text-align:right;color:var(--dim)}
.seg{font:calc(var(--u)*11)/2 var(--mono);padding:0 calc(var(--u)*9);border:1px solid rgba(196,131,77,.35);color:var(--dim);cursor:pointer}
.seg.on{background:var(--vellum);color:var(--ink);border-color:var(--vellum)}
.temps{display:flex;gap:calc(var(--u)*8)}
.temp{flex:1;border:1px solid rgba(196,131,77,.35);padding:calc(var(--u)*13) calc(var(--u)*9);text-align:center;position:relative}
.temp b{display:block;font:400 calc(var(--u)*24) var(--mono);color:var(--dim)}
.temp span{font:calc(var(--u)*17) var(--serif);font-variant:small-caps;letter-spacing:.08em}
.temp p{font:italic calc(var(--u)*12)/1.3 var(--serif);color:var(--dim);margin-top:calc(var(--u)*4);min-height:2.6em}
.temp.on{background:rgba(208,67,44,.2);box-shadow:inset 0 calc(var(--u)*-3) 0 var(--rubric)}
.temp.on b{color:var(--vellum)}
.qnote{font:italic calc(var(--u)*12) var(--serif);color:var(--dim);text-align:right;padding-right:calc(var(--u)*8)}
.qnote.warn{color:var(--gold)}
#ui .keys{width:100%;border-collapse:collapse;align-self:flex-start}
.keys th{font:600 calc(var(--u)*10) var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--copper2);text-align:left;padding:0 0 calc(var(--u)*6);border-bottom:1px solid var(--copper)}
.keys td{font-size:calc(var(--u)*16);height:calc(var(--u)*33);border-bottom:1px solid rgba(196,131,77,.22)}
.keys td:first-child{font-style:italic;width:40%}
.clist{width:calc(var(--u)*270);overflow-y:auto;flex:none;border-right:1px solid rgba(196,131,77,.4);padding-right:calc(var(--u)*10);scrollbar-width:thin;scrollbar-color:var(--copper) transparent}
.centry{display:flex;gap:calc(var(--u)*10);align-items:baseline;padding:calc(var(--u)*6) calc(var(--u)*8);font-size:calc(var(--u)*15);border:1px solid transparent;color:#bfb196}
.centry b{font:calc(var(--u)*10) var(--mono);color:var(--copper)}
.centry.on{color:#fff6e0;background:rgba(196,131,77,.14)}
.centry.focus{border-color:var(--copper2)}
.reader{flex:1;overflow-y:auto;padding-right:calc(var(--u)*14);user-select:text;scrollbar-width:thin;scrollbar-color:var(--copper) transparent}
.reader h4{font:400 calc(var(--u)*25) var(--serif);font-variant:small-caps;letter-spacing:.06em}
#ui .reader .flourish{width:calc(var(--u)*240);margin:calc(var(--u)*2) 0 calc(var(--u)*14)}
.reader p{font-size:calc(var(--u)*17);line-height:1.6;margin-bottom:.8em;max-width:34em}
.reader p:first-of-type::first-letter{float:left;font-size:3.1em;line-height:.9;padding:.04em .1em 0 0;color:var(--rubric)}

/* ── choice */
.choice .scrim{background:radial-gradient(ellipse at center,rgba(8,5,11,.88),rgba(8,5,11,.62))}
.ask{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(calc(var(--u)*860),94%);display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*16);text-align:center;animation:late 1.4s}
.ask h3{font:italic 400 calc(var(--u)*34)/1.3 var(--serif);text-wrap:balance}
.ask .bmono{animation:none}
.ask nav{display:flex;gap:calc(var(--u)*18);width:100%;margin-top:calc(var(--u)*14)}
.answer{flex:1;border:1px solid rgba(196,131,77,.45);padding:calc(var(--u)*18) calc(var(--u)*16);background:${grain},rgba(16,12,17,.9);display:flex;flex-direction:column;gap:calc(var(--u)*10);align-items:center;font-size:calc(var(--u)*19);line-height:1.35;transition:.2s}
.answer b{font:400 calc(var(--u)*12) var(--mono);color:var(--copper2)}
.answer em{font-size:calc(var(--u)*14);color:var(--dim)}
.answer.focus{border-color:var(--vellum);translate:0 calc(var(--u)*-6);background-color:rgba(60,24,20,.92);box-shadow:0 calc(var(--u)*12) calc(var(--u)*30) #000,inset 0 calc(var(--u)*-3) 0 var(--rubric)}

/* ── evaluation report */
.report{background:${grain},radial-gradient(ellipse at 50% 45%,#1a1217,#08060a 78%);animation:late .9s;z-index:6}
.rsheet{position:absolute;left:50%;top:50%;translate:-50% -50%;width:calc(var(--u)*1120);height:calc(var(--u)*668);display:flex;flex-direction:column;padding:calc(var(--u)*22) calc(var(--u)*40) calc(var(--u)*12);background:${grain},linear-gradient(160deg,#1c151a,#100c11 70%);border:1px solid var(--copper);box-shadow:0 0 0 calc(var(--u)*5) #100c11,0 0 0 calc(var(--u)*6) rgba(196,131,77,.5),0 calc(var(--u)*30) calc(var(--u)*80) #000}
#ui .rsheet>.corner{position:absolute;width:calc(var(--u)*140);height:calc(var(--u)*140);right:calc(var(--u)*-42);top:calc(var(--u)*-42);opacity:.28}
.rsheet header{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*5);position:relative}
#ui .rsheet header .lt{height:calc(var(--u)*40);max-width:calc(var(--u)*800)}
.rsheet header p{font:italic calc(var(--u)*15) var(--serif);color:var(--copper2);letter-spacing:.06em}
#ui .rsheet header .flourish{width:calc(var(--u)*380)}
.rsheet header .folio{position:absolute;left:0;top:0;margin:0}
.rbody{flex:1;min-height:0;display:flex;gap:calc(var(--u)*30);margin-top:calc(var(--u)*8)}
#ui .bench{flex:1;border-collapse:collapse;align-self:flex-start}
.bench th{font:600 calc(var(--u)*10) var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--copper2);text-align:left;padding-bottom:calc(var(--u)*5);border-bottom:1px solid var(--copper)}
.bench th:nth-child(2),.bench td:nth-child(2){text-align:right;padding-right:calc(var(--u)*20)}
.bench td{height:calc(var(--u)*40);border-bottom:1px solid rgba(196,131,77,.22);white-space:nowrap}
.bench td:first-child{font-size:calc(var(--u)*17);font-variant:small-caps;letter-spacing:.06em;width:calc(var(--u)*170)}
.bench td b{display:block;font:400 calc(var(--u)*19)/1.05 var(--mono);color:#fff0cc}
.bench td small{display:block;font:calc(var(--u)*11)/1.25 var(--mono);color:var(--dim)}
.bench td:nth-child(2){width:calc(var(--u)*125)}
.bench td:last-child{font-style:italic;font-size:calc(var(--u)*15);color:#c9bca0}
.rsheet aside{width:calc(var(--u)*276);flex:none;display:flex;flex-direction:column;justify-content:space-between;gap:calc(var(--u)*10);border-left:1px solid rgba(196,131,77,.4);padding-left:calc(var(--u)*24);text-align:center}
.rank{position:relative;isolation:isolate;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*2);padding-top:calc(var(--u)*14)}
#ui .rank .seal{position:absolute;z-index:-1;width:calc(var(--u)*170);height:calc(var(--u)*170);left:50%;top:0;margin-left:calc(var(--u)*-85);opacity:.3;stroke:var(--gold)}
#ui .rank .seal circle{fill:none}
.rank b{font:400 calc(var(--u)*70)/1.15 var(--serif);color:var(--gold);text-shadow:0 calc(var(--u)*3) 0 #000,0 0 calc(var(--u)*24) #000}
.rank h4{font:400 calc(var(--u)*21) var(--serif);font-variant:small-caps;letter-spacing:.12em;margin-top:calc(var(--u)*6);text-shadow:0 0 6px #000}
.rank p{font:italic calc(var(--u)*13)/1.35 var(--serif);color:var(--dim);text-wrap:balance}
.rsheet h5{font:600 calc(var(--u)*10) var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--copper2);margin-bottom:calc(var(--u)*5)}
.phasechart div{display:grid;grid-template-columns:calc(var(--u)*24) 1fr calc(var(--u)*52);align-items:center;gap:calc(var(--u)*8);height:calc(var(--u)*19)}
.phasechart span{font-size:calc(var(--u)*13);color:var(--dim);text-align:right}
.phasechart i{height:calc(var(--u)*7);background:rgba(196,131,77,.16)}
.phasechart u{display:block;height:100%;background:linear-gradient(90deg,var(--copper),var(--gold))}
.phasechart em{font:normal calc(var(--u)*11) var(--mono);text-align:right}
.record{min-height:calc(var(--u)*92);border-top:1px solid rgba(196,131,77,.4);padding-top:calc(var(--u)*9)}
.record p{font:calc(var(--u)*11)/1.4 var(--mono);color:var(--vellum);text-wrap:balance}
.record em{display:block;font-size:calc(var(--u)*13);color:var(--dim);margin-top:calc(var(--u)*4);text-wrap:balance}
.record.new em{color:var(--verd)}
.verdict{font:italic calc(var(--u)*22)/1.3 var(--serif);text-align:center;text-wrap:balance;color:#fff0d6;border-top:1px solid var(--copper);border-bottom:1px solid var(--copper);padding:calc(var(--u)*11) calc(var(--u)*30);min-height:calc(var(--u)*52)}
.rsheet footer{display:flex;justify-content:center;padding-top:calc(var(--u)*9)}
.go{display:flex;align-items:center;gap:calc(var(--u)*12);font-size:calc(var(--u)*19);color:#fff6e0;letter-spacing:.04em}
#ui .go .mani{opacity:1;translate:0 0}
.rv{animation:rv .7s var(--d) both cubic-bezier(.2,.7,.2,1)}
@keyframes rv{from{opacity:0;translate:0 calc(var(--u)*7)}}
.rv.stamp{animation-name:stamp}
@keyframes stamp{from{opacity:0;scale:1.5;filter:blur(5px)}}
.report.all .rv{animation:none}
.bestrun{position:absolute;left:0;bottom:9%;font:calc(var(--u)*10) var(--mono);letter-spacing:.18em;text-transform:uppercase;color:var(--dim);white-space:nowrap;text-shadow:0 1px 3px #000;animation:late 1.6s}
.bestrun b{font-weight:400;color:var(--copper2);margin-left:calc(var(--u)*10)}
.title:not(.ready) .bestrun{display:none}

/* ── credits */
.credits{position:absolute;inset:0;z-index:6;background:${grain},#09070a;pointer-events:auto;overflow:hidden}
.roll{position:absolute;left:0;right:0;top:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:calc(var(--u)*10);will-change:transform}
.ctitle{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*8)}.ctitle .lt{height:calc(var(--u)*54)}
.roll p{font-size:calc(var(--u)*19);max-width:min(calc(var(--u)*720),90%);line-height:1.45}
.roll p.head{font:400 calc(var(--u)*15) var(--mono);letter-spacing:.3em;text-transform:uppercase;color:var(--copper2);margin-top:calc(var(--u)*20)}
.roll .gap{height:calc(var(--u)*24)}
.roll .fin{font-style:italic;color:var(--dim);letter-spacing:.3em;margin-top:calc(var(--u)*30)}
.credits~.skip{z-index:9}

/* ── loading */
.loading{position:absolute;inset:0;z-index:10;background:${grain},radial-gradient(ellipse at 50% 40%,#191218,#08060a 75%);pointer-events:auto;transition:opacity .7s}
.loading.gone{opacity:0;pointer-events:none;visibility:hidden;transition:opacity .7s,visibility 0s .7s}
.lwrap{position:absolute;left:50%;top:50%;translate:-50% -50%;width:calc(var(--u)*660);display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*26)}
.ltitle{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*5)}
.ltitle .lt{height:calc(var(--u)*30)}
.ltitle p{font:italic calc(var(--u)*14) var(--serif);color:var(--copper2);letter-spacing:.2em;margin-top:calc(var(--u)*3)}
.chart{width:100%;border-top:1px solid var(--copper);border-bottom:1px solid var(--copper);padding:calc(var(--u)*10) 0}
.chead,.cfoot{display:flex;justify-content:space-between;font:calc(var(--u)*10) var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--dim)}
.chead b{color:var(--vellum);font-weight:400}
#ui .chart svg{width:100%;height:auto;margin:calc(var(--u)*6) 0}
.chart .grid{stroke:rgba(196,131,77,.16);stroke-width:1}
.chart .axis{stroke:var(--copper);stroke-width:1.2}
.chart text{fill:var(--dim);font:11px var(--mono);text-anchor:end}
.chart .faint{stroke:rgba(234,223,196,.13);stroke-width:1;stroke-dasharray:2 3}
.chart .curve{stroke:var(--copper2);stroke-width:2;stroke-linejoin:round}
#ui .chart circle.tip{fill:var(--vellum)}
.lore{text-align:center;height:calc(var(--u)*150);overflow:hidden;width:100%}
.lore.in{animation:late .9s}
.lore h4{font:400 calc(var(--u)*17) var(--serif);font-variant:small-caps;letter-spacing:.14em;color:#f08a68;margin-bottom:calc(var(--u)*6)}
.lore p{font:italic calc(var(--u)*15)/1.55 var(--serif);text-wrap:balance;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.loading .tip{font:calc(var(--u)*11)/1.6 var(--mono);color:var(--dim);text-align:center;min-height:3.2em}
`;
