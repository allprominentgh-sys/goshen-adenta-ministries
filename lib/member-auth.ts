import { SignJWT, jwtVerify } from "jose";
export const memberCookieName = "goshen_member_session";
function secret(){const value=process.env.AUTH_SECRET;if(!value)throw new Error("AUTH_SECRET is not configured");return new TextEncoder().encode(value);}
export type MemberSession={sub:string;email:string|null;name:string};
export async function createMemberSession(member:MemberSession){return new SignJWT({email:member.email,name:member.name}).setProtectedHeader({alg:"HS256"}).setSubject(member.sub).setIssuedAt().setExpirationTime("14d").sign(secret());}
export async function readMemberSession(token?:string):Promise<MemberSession|null>{if(!token)return null;try{const {payload}=await jwtVerify(token,secret());if(!payload.sub||typeof payload.name!=="string"||(payload.email!==null&&typeof payload.email!=="string"))return null;return{sub:payload.sub,email:typeof payload.email==="string"?payload.email:null,name:payload.name};}catch{return null;}}
