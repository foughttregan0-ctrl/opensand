import { World } from "./sim/world.js";
import { EntitySystem } from "./sim/entities.js";
import { Renderer } from "./sim/render.js";
import { Input } from "./ui/input.js";
import { UI } from "./ui/ui.js";
import { TILE } from "./sim/types.js";

class Game {
  constructor(){
    this.canvas = document.getElementById("game");
    this.ctx = this.canvas.getContext("2d");
    this.speed = 4;
    this.running = true;
    this.ui = new UI(this);
    this.input = new Input(this.canvas);
    this._initFromControls();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
    window.addEventListener("keydown",(e)=>{
      if(e.code==="Space") this.toggle();
      if(e.code==="Period") this.stepOnce();
    });
  }
  _initFromControls(){
    const seed = document.getElementById("seed").value || Math.random().toString(36).slice(2);
    this.seed = seed;
    this.world = new World(
      parseInt(document.getElementById("mapSize").value,10),
      seed,
      parseInt(document.getElementById("water").value,10),
      parseInt(document.getElementById("tempOffset").value,10),
      parseInt(document.getElementById("moistOffset").value,10),
    );
    this.entities = new EntitySystem(this.world);
    this.renderer = new Renderer(this.world, this.canvas);
  }
  newWorld(clearSeed){
    if(clearSeed) document.getElementById("seed").value = "";
    this._initFromControls();
    this.ui.toast("Generated world with seed "+this.seed);
  }
  toggle(){ this.running=!this.running; }
  stepOnce(){ this._step(1/this.speed); this._render(); }
  save(){
    const save = {
      seed:this.seed,
      world:{
        size:this.world.size, water:this.world.waterLevel,
        tempOffset:this.world.tempOffset, moistOffset:this.world.moistOffset,
        tiles:Array.from(this.world.tiles), height:Array.from(this.world.height),
        temp:Array.from(this.world.temp), moist:Array.from(this.world.moist),
        biome:Array.from(this.world.biome)
      },
      entities:this.entities.entities,
      tribes:this.entities.tribes
    };
    localStorage.setItem("opensand_save", JSON.stringify(save));
    this.ui.toast("Saved to localStorage");
  }
  load(){
    const raw=localStorage.getItem("opensand_save");
    if(!raw){ this.ui.toast("No save found"); return; }
    const s=JSON.parse(raw);
    this.world = new World(s.world.size, s.seed, s.world.water, s.world.tempOffset, s.world.moistOffset);
    this.world.tiles = new Uint8Array(s.world.tiles);
    this.world.height = Float32Array.from(s.world.height);
    this.world.temp = Float32Array.from(s.world.temp);
    this.world.moist = Float32Array.from(s.world.moist);
    this.world.biome = new Uint8Array(s.world.biome);
    this.entities = new EntitySystem(this.world);
    this.entities.entities = s.entities;
    this.entities.tribes = s.tribes||[];
    this.renderer = new Renderer(this.world, this.canvas);
    this.ui.toast("Loaded");
  }
  foundVillage(){
    const {x,y} = this._mouseWorld();
    const t=this.entities.foundVillage(x,y);
    this.ui.toast("Founded "+t.name);
  }
  _mouseWorld(){
    const Z=this.renderer.zoom;
    const sx=Math.max(0,Math.min(this.world.size-1, Math.floor(this.renderer.offsetX)));
    const sy=Math.max(0,Math.min(this.world.size-1, Math.floor(this.renderer.offsetY)));
    const wx = sx + Math.floor(this.input.mouse.x / Z);
    const wy = sy + Math.floor(this.input.mouse.y / Z);
    return {x:wx, y:wy};
  }
  _toolAction(){
    const tool=document.getElementById("tool").value;
    const {x,y} = this._mouseWorld();
    const b = parseInt(document.getElementById("brush").value,10);
    if(tool==="paint_land") this.world.paint(x,y,"land",b);
    else if(tool==="paint_water") this.world.paint(x,y,"water",b);
    else if(tool==="plant_forest") this.world.paint(x,y,"forest",b);
    else if(tool==="fire") this.world.paint(x,y,"ignite",b);
    else if(tool==="spawn_sheep") this.entities.spawn(1,x,y);
    else if(tool==="spawn_wolf") this.entities.spawn(2,x,y);
    else if(tool==="spawn_human") this.entities.spawn(3,x,y);
    else if(tool==="meteor"){
      // simple meteor: burn a circle and damage entities
      for(let yy=-b*2;yy<=b*2;yy++) for(let xx=-b*2;xx<=b*2;xx++){
        if(xx*xx+yy*yy <= (b*2)*(b*2)){
          const X=x+xx, Y=y+yy;
          if(X>=0&&Y>=0&&X<this.world.size&&Y<this.world.size){
            const i=this.world.idx(X,Y);
            if(this.world.tiles[i]!==TILE.WATER) this.world.tiles[i]=TILE.BURNT;
          }
        }
      }
      for(const e of this.entities.entities){
        if(Math.hypot(e.x-x,e.y-y) < b*2+1) e.hp -= 80;
      }
    }else if(tool==="tornado"){
      for(let i=0;i<b;i++) this.entities.spawn(5, x+(Math.random()*2-1), y+(Math.random()*2-1), {hp:200});
    }else if(tool==="earthquake"){
      // convert a noisy line to sand/rock
      const len = b*10;
      for(let i=-len;i<=len;i++){
        const X=x+i, Y=y+Math.floor((Math.random()*2-1)*b);
        if(X>=0&&Y>=0&&X<this.world.size&&Y<this.world.size){
          const idx=this.world.idx(X,Y);
          if(this.world.tiles[idx]!==TILE.WATER) this.world.tiles[idx]=TILE.MOUNTAIN;
        }
      }
    }
  }
  _step(dt){
    // input: painting/god powers
    if(this.input.mouse.down) this._toolAction();
    // simulation
    for(let i=0;i<this.speed;i++) this.entities.step(dt);
  }
  _render(){
    this.renderer.draw(this.entities.entities, this.entities.tribes);
    const {x,y}=this._mouseWorld();
    const i=this.world.idx(Math.min(this.world.size-1,Math.max(0,x)), Math.min(this.world.size-1,Math.max(0,y)));
    const info = `Seed:${this.seed}  Time:${performance.now().toFixed(0)}  Zoom:${this.renderer.zoom}  Cursor:${x},${y}`;
    this.ui.updateHud(info);
  }
  _loop(){
    if(this.running) this._step(1/this.speed);
    this._render();
    requestAnimationFrame(this._loop);
  }
}

window.game = new Game();
