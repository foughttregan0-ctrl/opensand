import { ValueNoise, RNG } from "../lib/noise.js";
import { TILE, BIOME } from "./types.js";

export class World {
  constructor(size=256, seedStr="opensand", waterLevel=5, tempOffset=0, moistOffset=0){
    this.size = size;
    this.seedStr = seedStr;
    this.rng = new RNG(seedStr);
    this.noise = new ValueNoise(seedStr);
    this.waterLevel = waterLevel;
    this.tempOffset = tempOffset;
    this.moistOffset = moistOffset;
    this.time = 0;
    this.cells = new Array(size*size);
    this.height = new Float32Array(size*size);
    this.temp = new Float32Array(size*size);
    this.moist = new Float32Array(size*size);
    this.biome = new Uint8Array(size*size);
    this.resources = new Uint16Array(size*size); // bitset: wood(1), stone(2), food(4)
    this._gen();
  }
  idx(x,y){ return y*this.size+x; }
  inBounds(x,y){ return x>=0 && x<this.size && y>=0 && y<this.size; }

  _gen(){
    const N=this.size;
    const cx = N/2, cy = N/2;
    for(let y=0;y<N;y++){
      for(let x=0;x<N;x++){
        const i=this.idx(x,y);
        const dx=(x-cx)/N, dy=(y-cy)/N;
        const dist = Math.sqrt(dx*dx+dy*dy);
        const island = 1 - Math.min(1, dist*1.6); // island mask
        const h = this.noise.fbm(x,y,5,2,0.5,0.015)*0.6 + island*0.6;
        this.height[i]=h*100;
      }
    }
    // temperature + moisture
    for(let y=0;y<N;y++){
      for(let x=0;x<N;x++){
        const i=this.idx(x,y);
        const lat = 1 - Math.abs((y/N)*2 - 1); // equator center: 0
        const tNoise = this.noise.fbm(x+999,y+999,4,2,0.5,0.02);
        const mNoise = this.noise.fbm(x-999,y-555,4,2,0.5,0.02);
        let t = (1-lat)*80 + (tNoise*20) + 10 + this.tempOffset; // C-ish
        let m = (mNoise*50) + 50 + this.moistOffset; // 0..100
        // elevation cooling
        t -= Math.max(0, (this.height[i]-40))*0.5;
        this.temp[i]=t;
        this.moist[i]=m;
      }
    }
    // tiles + biomes
    this.tiles = new Uint8Array(N*N);
    for(let y=0;y<N;y++){
      for(let x=0;x<N;x++){
        const i=this.idx(x,y);
        const h=this.height[i], t=this.temp[i], m=this.moist[i];
        let tile=TILE.GRASS, biome=BIOME.PLAINS;
        if(h < this.waterLevel){ tile=TILE.WATER; biome=BIOME.OCEAN; }
        else if(h < this.waterLevel+2){ tile=TILE.SAND; biome=BIOME.BEACH; }
        else if(h > 75){ tile=TILE.MOUNTAIN; biome=BIOME.ALPINE; if(t<0) tile=TILE.SNOW; }
        else{
          if(t>30 && m<30) { tile=TILE.SAND; biome=BIOME.DESERT; }
          else if(t<0 && m<40) { tile=TILE.SNOW; biome=BIOME.TUNDRA; }
          else if(m>65 && t>20) { tile=TILE.FOREST; biome=BIOME.JUNGLE; }
          else if(m>55 && t<15) { tile=TILE.FOREST; biome=BIOME.TAIGA; }
          else if(m>45) { tile=TILE.FOREST; biome=BIOME.FOREST; }
          else { tile=TILE.GRASS; biome=BIOME.PLAINS; }
        }
        this.tiles[i]=tile;
        this.biome[i]=biome;
        let res=0;
        if(tile===TILE.FOREST) res|=1;
        if(tile===TILE.MOUNTAIN||tile===TILE.SNOW) res|=2;
        if(tile!==TILE.WATER && biome!==BIOME.DESERT) res|=4;
        this.resources[i]=res;
      }
    }
  }

  paint(x,y,kind,brush=1){
    for(let yy=y-brush; yy<=y+brush; yy++){
      for(let xx=x-brush; xx<=x+brush; xx++){
        if(!this.inBounds(xx,yy)) continue;
        const d = Math.hypot(xx-x, yy-y);
        if(d>brush+0.2) continue;
        const i=this.idx(xx,yy);
        if(kind==="land"){
          this.height[i]+=6;
          if(this.height[i] >= this.waterLevel) this.tiles[i]=TILE.GRASS;
        }else if(kind==="water"){
          this.height[i]-=6;
          if(this.height[i] < this.waterLevel) this.tiles[i]=TILE.WATER;
        }else if(kind==="forest"){
          if(this.tiles[i]!==TILE.WATER) this.tiles[i]=TILE.FOREST;
        }else if(kind==="ignite"){
          if(this.tiles[i]===TILE.FOREST||this.tiles[i]===TILE.GRASS) this.tiles[i]=TILE.BURNT;
        }
      }
    }
  }
}
