import { createHash, createHmac, randomUUID } from "node:crypto";

const endpoint = () => {
  const value = process.env.AWS_ENDPOINT_URL_S3;
  if (!value) throw new Error("Neon Object Storage endpoint is not configured.");
  return new URL(value);
};
const bucket = () => {
  const value = process.env.NEON_GALLERY_BUCKET;
  if (!value) throw new Error("Neon Gallery bucket is not configured.");
  return value;
};
const credentials = () => {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || "eu-central-1";
  if (!accessKeyId || !secretAccessKey) throw new Error("Neon Object Storage credentials are not configured.");
  return { accessKeyId, secretAccessKey, region };
};
const hmac = (key: Buffer | string, value: string) => createHmac("sha256", key).update(value).digest();
const enc = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());

export function createGalleryObjectKey(filename: string) {
  const ext = filename.toLowerCase().match(/\.(jpe?g|png|webp)$/)?.[0] || ".jpg";
  return `church-gallery/${new Date().toISOString().slice(0,10)}/${randomUUID()}${ext}`;
}

export function presignGalleryObject(method: "PUT" | "GET", key: string, contentType?: string) {
  const { accessKeyId, secretAccessKey, region: configuredRegion } = credentials();
  const base = endpoint();
  // Neon S3 signing must use the region encoded in this branch endpoint.
  const endpointRegion = base.hostname.match(/\\.((?:us|eu|ap)-[a-z]+-\\d)\\.aws\\.neon\\.tech$/)?.[1];
  const region = endpointRegion || configuredRegion;
  const host = base.host;
  const path = `${base.pathname.replace(/\/$/, "")}/${enc(bucket())}/${key.split("/").map(enc).join("/")}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0,8);
  const scope = `${date}/${region}/s3/aws4_request`;
  const params: Record<string,string> = {
    "X-Amz-Algorithm":"AWS4-HMAC-SHA256",
    "X-Amz-Credential":`${accessKeyId}/${scope}`,
    "X-Amz-Date":amzDate,
    "X-Amz-Expires":"900",
    "X-Amz-SignedHeaders":"host"
  };
  const query = Object.entries(params).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${enc(k)}=${enc(v)}`).join("&");
  const canonicalHeaders = `host:${host}`;
  const payloadHash = "UNSIGNED-PAYLOAD";
  const canonicalRequest = [method,path,query,canonicalHeaders,"host",payloadHash].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256",amzDate,scope,createHash("sha256").update(canonicalRequest).digest("hex")].join("\n");
  const kDate = hmac("AWS4"+secretAccessKey,date);
  const kRegion = hmac(kDate,region);
  const kService = hmac(kRegion,"s3");
  const kSigning = hmac(kService,"aws4_request");
  const signature = createHmac("sha256",kSigning).update(stringToSign).digest("hex");
  const url = new URL(path,base);
  url.search = query + "&X-Amz-Signature=" + signature;
  return { url:url.toString(), contentType };
}

export function isNeonGalleryKey(value: string) {
  return value.startsWith("neon:");
}
