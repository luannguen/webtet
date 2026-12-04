export function samplePaper(u:number):{x:number;z:number;top:number;bottom:number};
export function paperFace(side:'left'|'right',offset?:number):string;
export function paperEdge(side:'left'|'right',offset?:number):string;
export function paperLighting(side:'left'|'right'):{u:number;color:string}[];
