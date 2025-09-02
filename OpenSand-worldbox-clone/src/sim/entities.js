import { ENTITY, TILE } from "./types.js";
import { RNG } from "../lib/noise.js";

export class EntitySystem {
  constructor(world){
    this.world = world;
    this.rng = new RNG(world.seedStr+"entities");
    this.entities = []; // {id,type,x,y,vx,vy,hp,age,tribe?}
    this.grid = new Map(); // spatial hash
    this.nextId=1;
    this.effects=[]; // transient effects (meteors, tornadoes)
    this.tribes=[]; // {id, name, color, members:[], villages:[{x,y,pop,stock}], relations:Map}
  }
  spawn(type,x,y,extra={}){
    const e = { id:this.nextId++, type, x, y, vx:0, vy:0, hp:100, age:0, ...extra };
    this.entities.push(e); return e;
  }
  foundVillage(x,y){
    const name = "Clan " + Math.abs(this.rng.int(100,999));
    const color = `hsl(${this.rng.int(0,360)} 70% 60%)`;
    const tribe = { id:this.nextId++, name, color, members:[], villages:[{x,y,pop:4,stock:{food:20,wood:10,stone:5}}], relations:new Map() };
    // start villagers
    for(let i=0;i<4;i++) this.spawn(3, x+Math.random()*2-1, y+Math.random()*2-1, {tribe:tribe.id});
    this.tribes.push(tribe);
    return tribe;
  }
  byCell(x,y){ return this.world.idx(Math.floor(x),Math.floor(y)); }
  walkable(x,y){
    const i=this.byCell(x,y);
    const tile=this.world.tiles[i];
    return tile!==TILE.WATER;
  }
  _hash(x,y){ return (Math.floor(x/4)<<16) ^ Math.floor(y/4); }
  _rebuildGrid(){
    this.grid.clear();
    for(const e of this.entities){
      const h=this._hash(e.x,e.y);
      if(!this.grid.has(h)) this.grid.set(h,[]);
      this.grid.get(h).push(e);
    }
  }
  nearby(x,y,r=5){
    const res=[];
    const cell=4;
    const minH=this._hash(x-r,y-r), maxH=this._hash(x+r,y+r);
    for(let yy=Math.floor((y-r)/cell); yy<=Math.floor((y+r)/cell); yy++){
      for(let xx=Math.floor((x-r)/cell); xx<=Math.floor((x+r)/cell); xx++){
        const h=(xx<<16)^yy;
        const arr=this.grid.get(h); if(!arr) continue;
        for(const e of arr){
          if(Math.hypot(e.x-x,e.y-y)<=r) res.push(e);
        }
      }
    }
    return res;
  }
  step(dt){
    const W=this.world.size;
    // behaviors
    for(const e of this.entities){
      e.age += dt;
      if(e.type===1){ // herbivore
        // wander and eat grass/forest
        e.vx += (Math.random()-.5)*0.2;
        e.vy += (Math.random()-.5)*0.2;
        const i=this.byCell(e.x,e.y);
        if(this.world.tiles[i]===TILE.GRASS) { e.hp=Math.min(100,e.hp+0.1); }
        if(this.world.tiles[i]===TILE.FOREST && Math.random()<0.01){ this.world.tiles[i]=TILE.GRASS; }
      }else if(e.type===2){ // carnivore
        // chase nearest herb/herman
        const targets=this.nearby(e.x,e.y,8).filter(o=>o.type===1||o.type===3);
        if(targets[0]){
          const t=targets[0]; const a=Math.atan2(t.y-e.y, t.x-e.x);
          e.vx+=Math.cos(a)*0.4; e.vy+=Math.sin(a)*0.4;
          if(Math.hypot(t.x-e.x,t.y-e.y)<1){ t.hp-=0.7; e.hp=Math.min(100,e.hp+0.4); }
        }else{
          e.vx += (Math.random()-.5)*0.2; e.vy += (Math.random()-.5)*0.2;
        }
      }else if(e.type===3){ // human
        // simple survival + tribe logistics
        const tribe=this.tribes.find(t=>t.id===e.tribe);
        if(tribe){
          const v=tribe.villages[0];
          // gather if low stock
          const i=this.byCell(e.x,e.y);
          if(v.stock.food<50){
            if(this.world.tiles[i]===TILE.FOREST||this.world.tiles[i]===TILE.GRASS){
              v.stock.food++; e.hp=Math.min(100,e.hp+0.05);
            }else{ this._wander(e); }
          }else if(v.stock.wood<60){
            if(this.world.tiles[i]===TILE.FOREST){ v.stock.wood++; if(Math.random()<0.02) this.world.tiles[i]=TILE.GRASS; }
            else this._wander(e);
          }else{
            // expand population slowly
            if(Math.random()<0.001) this.spawn(3, v.x+Math.random()*3-1.5, v.y+Math.random()*3-1.5, {tribe:tribe.id});
            // patrol
            this._wander(e,0.2);
          }
        }else{
          this._wander(e);
        }
      }else if(e.type===4){ // fire
        // spread to neighbors on flammable tiles then burn out
        const i=this.byCell(e.x,e.y);
        const tile=this.world.tiles[i];
        if(tile===TILE.FOREST||tile===TILE.GRASS){
          this.world.tiles[i]=TILE.BURNT;
          if(Math.random()<0.5){
            for(let yy=-1;yy<=1;yy++) for(let xx=-1;xx<=1;xx++){
              if(xx||yy) if(Math.random()<0.2 && this.walkable(e.x+xx, e.y+yy)) this.spawn(4,e.x+xx,e.y+yy);
            }
          }
        }
        e.hp-=1.5;
      }else if(e.type===5){ // tornado (particle)
        e.vx += (Math.random()-.5)*0.5; e.vy += (Math.random()-.5)*0.5;
        // destroy tiles
        const i=this.byCell(e.x,e.y);
        if(this.world.tiles[i]!==TILE.WATER) this.world.tiles[i]=TILE.SAND;
        for(const n of this.nearby(e.x,e.y,1.2)){
          if(n.type<4) n.hp -= 5;
        }
        e.hp-=0.2;
      }
      // integration
      e.vx *= 0.85; e.vy *= 0.85;
      e.x = Math.max(0, Math.min(W-1.01, e.x + e.vx*dt));
      e.y = Math.max(0, Math.min(W-1.01, e.y + e.vy*dt));
      // death
      if(e.hp<=0) e.dead=true;
    }
    // remove dead
    this.entities = this.entities.filter(e=>!e.dead);
    this._rebuildGrid();
  }
  _wander(e,mag=0.4){
    e.vx += (Math.random()-.5)*mag;
    e.vy += (Math.random()-.5)*mag;
  }
}
