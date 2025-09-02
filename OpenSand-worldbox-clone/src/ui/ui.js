export class UI {
  constructor(game){
    this.g=game;
    this.el = {
      btnPlayPause: document.getElementById("btnPlayPause"),
      btnStep: document.getElementById("btnStep"),
      speed: document.getElementById("speed"),
      btnSave: document.getElementById("btnSave"),
      btnLoad: document.getElementById("btnLoad"),
      btnReset: document.getElementById("btnReset"),
      gen: document.getElementById("gen"),
      seed: document.getElementById("seed"),
      mapSize: document.getElementById("mapSize"),
      water: document.getElementById("water"),
      tempOffset: document.getElementById("tempOffset"),
      moistOffset: document.getElementById("moistOffset"),
      tool: document.getElementById("tool"),
      brush: document.getElementById("brush"),
      hud: document.getElementById("hud"),
      toast: document.getElementById("toast"),
      btnFoundVillage: document.getElementById("btnFoundVillage"),
      btnToggleBorders: document.getElementById("btnToggleBorders"),
      btnHeat: document.getElementById("btnHeat"),
      btnMoist: document.getElementById("btnMoist"),
      btnBiome: document.getElementById("btnBiome"),
      btnFps: document.getElementById("btnFps"),
    };
    this._wire();
  }
  toast(msg,ms=1500){
    const t=this.el.toast; t.textContent=msg; t.style.display="block";
    setTimeout(()=>t.style.display="none", ms);
  }
  _wire(){
    const g=this.g, el=this.el;
    el.btnPlayPause.onclick=()=>g.toggle();
    el.btnStep.onclick=()=>g.stepOnce();
    el.speed.oninput=()=>g.speed=parseInt(el.speed.value,10);
    el.btnSave.onclick=()=>g.save();
    el.btnLoad.onclick=()=>g.load();
    el.btnReset.onclick=()=>g.newWorld(true);
    el.gen.onclick=()=>g.newWorld(false);
    el.btnFoundVillage.onclick=()=>g.foundVillage();
    el.btnToggleBorders.onclick=()=>{ g.renderer.showBorders=!g.renderer.showBorders; };
    el.btnHeat.onclick=()=>{ g.renderer.showTemp=!g.renderer.showTemp; g.renderer.showMoist=g.renderer.showBiome=false; };
    el.btnMoist.onclick=()=>{ g.renderer.showMoist=!g.renderer.showMoist; g.renderer.showTemp=g.renderer.showBiome=false; };
    el.btnBiome.onclick=()=>{ g.renderer.showBiome=!g.renderer.showBiome; g.renderer.showTemp=g.renderer.showMoist=false; };
    el.btnFps.onclick=()=>{ g.renderer.showFps=!g.renderer.showFps; };
  }
  updateHud(info){
    this.el.hud.textContent = info;
  }
}
