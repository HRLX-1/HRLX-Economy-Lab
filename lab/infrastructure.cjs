'use strict';
// E04 candidate component: individual physical assets with independent levels and actual investment.
// No timer gate or victory scoring. This is an experimental lab model.
function validate(n){if(!Number.isInteger(n)||n<1)throw Error('positive integer required');return n;}
class Infrastructure {
 constructor(definitions){this.defs=definitions;this.assets=new Map();this.nextId=1;}
 add(type,owner,level=1){validate(level);const d=this.defs[type];if(!d||level>d.maxLevel)throw Error('unknown asset/level');const id=this.nextId++;this.assets.set(id,{id,type,owner,level,active:true,project:null});return id;}
 asset(id,owner){const a=this.assets.get(id);if(!a||a.owner!==owner)throw Error('asset owner mismatch');return a;}
 capacity(id,owner){const a=this.asset(id,owner),d=this.defs[a.type];return a.active?d.capacity[a.level-1]:0;}
 proposal(id,owner,kingdomLevel){const a=this.asset(id,owner),d=this.defs[a.type],level=a.level+1;if(a.project||level>kingdomLevel||level>d.maxLevel)return null;return {level,cost:{...d.upgrades[level-2].cost},work:d.upgrades[level-2].work};}
 beginUpgrade(id,owner,kingdomLevel,spend){const a=this.asset(id,owner),p=this.proposal(id,owner,kingdomLevel);if(!p||!spend(p.cost))return false;a.project={level:p.level,left:p.work};return true;}
 work(id,owner,assignedWorkers,dt){const a=this.asset(id,owner);if(!a.project)return false;if(!Number.isFinite(dt)||dt<0||!Number.isInteger(assignedWorkers)||assignedWorkers<0)throw Error('invalid work');a.project.left-=assignedWorkers*dt;if(a.project.left<=0){a.level=a.project.level;a.project=null;return true;}return false;}
 physical(owner){return [...this.assets.values()].filter(a=>a.owner===owner&&a.active).map(a=>({...a}));}
}
module.exports={Infrastructure};
