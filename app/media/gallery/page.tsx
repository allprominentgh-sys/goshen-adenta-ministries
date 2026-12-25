"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, ImagePlus, RefreshCw, ExternalLink, Eye, EyeOff, Trash2 } from "lucide-react";

type Photo = {
  id?: string | number;
  title?: string;
  image_url: string;
  alt_text?: string;
  caption?: string;
  is_published?: boolean;
};

const emptyPhoto: Photo = { title: "", image_url: "", alt_text: "", caption: "", is_published: true };

const MAX_IMAGE_DIMENSION = 2560;
const WEBP_QUALITY = 0.84;

async function convertPhotoToWebP(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Selected file is not an image.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare this photograph.");
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("WebP conversion failed in this browser.")), "image/webp", WEBP_QUALITY);
    });
    if (blob.type !== "image/webp") throw new Error("This browser does not support WebP conversion. Please use an updated browser.");
    const baseName = file.name.replace(/\\.[^.]+$/, "") || "photograph";
    return new File([blob], baseName + ".webp", { type: "image/webp", lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}

export default function MediaGalleryPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [form, setForm] = useState<Photo>(emptyPhoto);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    const urls = selectedFiles.map(file => URL.createObjectURL(file));
    setPreviewUrl(urls.join("|"));
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [selectedFiles]);

  async function loadPhotos() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/media/gallery", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load gallery.");
      setPhotos(Array.isArray(data.photos) ? data.photos : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load gallery.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadPhotos(); }, []);

  async function publishPhoto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    const failedFiles: File[] = [];
    const failures: string[] = [];
    let uploaded = 0;
    try {
      if (selectedFiles.length === 0) throw new Error("Choose at least one photograph to upload.");
      if (!String(form.title || "").trim()) throw new Error("Album or service title is required.");
      for (const file of selectedFiles) {
        try {
          const extension = file.name.toLowerCase().split(".").pop() || "";
          const mimeByExtension: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
          if (!mimeByExtension[extension]) throw new Error("Unsupported format. Use JPG, JPEG, PNG or WebP.");
          if (file.size <= 0 || file.size > 100 * 1024 * 1024) throw new Error("File must be larger than 0 bytes and no more than 100 MB.");
          const webpFile = await convertPhotoToWebP(file);
          const uploadMime = "image/webp";
          const uploadResponse = await fetch("/api/media/gallery/sign", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filename: webpFile.name, contentType: uploadMime, size: webpFile.size }),
          });
          const uploadData = await uploadResponse.json().catch(() => ({}));
          if (!uploadResponse.ok || !uploadData.key || !uploadData.uploadUrl) throw new Error(uploadData.error || "Could not prepare upload (HTTP " + uploadResponse.status + ").");
          const storageResponse = await fetch(uploadData.uploadUrl, { method: "PUT", headers: { "Content-Type": uploadMime }, body: webpFile });
          if (!storageResponse.ok) {
            const storageMessage = await storageResponse.text().catch(() => "");
            throw new Error("Neon Storage rejected the file (HTTP " + storageResponse.status + ")" + (storageMessage ? ": " + storageMessage.slice(0, 180) : "") + ".");
          }
          const response = await fetch("/api/media/gallery", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...form, image_url: "neon:" + uploadData.key }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error || "Could not save gallery record (HTTP " + response.status + ").");
          uploaded += 1;
        } catch (fileError) {
          failedFiles.push(file);
          failures.push(file.name + ": " + (fileError instanceof Error ? fileError.message : "Upload failed"));
        }
      }
      setSelectedFiles(failedFiles);
      if (uploaded > 0) {
        setNotice(uploaded + " photograph" + (uploaded === 1 ? "" : "s") + " saved to the church gallery.");
        await loadPhotos();
      }
      if (failures.length > 0) setError("Some photographs could not be uploaded:\n" + failures.join("\n"));
      if (failedFiles.length === 0) setForm(emptyPhoto);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to upload photographs.");
    } finally { setBusy(false); }
  }

  async function setPublished(photo: Photo, published: boolean) {
    if (!photo.id) {
      setError("This gallery record has no ID, so its publishing status cannot be changed here.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/media/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: photo.id, is_published: published }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update photograph.");
      setNotice(published ? "Photograph published." : "Photograph moved to draft.");
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update photograph.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="galleryPage">
      <header className="galleryHeader">
        <Link href="/media" className="backLink"><ArrowLeft size={17} /> Media dashboard</Link>
        <span className="departmentTag"><Camera size={15} /> MEDIA DEPARTMENT</span>
      </header>

      <section className="galleryHero">
        <div>
          <span className="eyebrow">MEDIA LIBRARY</span>
          <h1>Church <em>Gallery</em></h1>
          <p>Manage service photographs, albums, captions and the images displayed on the church website.</p>
        </div>
        <Camera className="heroCamera" size={66} strokeWidth={1.2} />
      </section>

      {notice && <div className="notice successNotice">{notice}</div>}
      {error && <div className="notice errorNotice">{error}</div>}

      <div className="galleryLayout">
        <section className="panel uploadPanel">
          <div className="panelHeading"><ImagePlus size={19} /><div><h2>Add a photograph</h2><p>Choose a photograph and add its details.</p></div></div>
          <form onSubmit={publishPhoto} className="galleryForm">
            <label>Album / service title
              <input required value={form.title || ""} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Sunday worship service" />
            </label>
            <label>Photograph (JPG, JPEG, PNG or WebP; max 100 MB — saved as WebP)
              <input
                required
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                multiple
                onChange={e => setSelectedFiles(Array.from(e.target.files || []))}
              />
            </label>
            {selectedFiles.length > 0 && (
              <div className="uploadPreviewList">
                {selectedFiles.map((file, index) => (
                  <div className="uploadPreview" key={file.name + index}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl.split("|")[index] || ""} alt={file.name} />
                    <span>{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                  </div>
                ))}
              </div>
            )}
            <label>Image description
              <input value={form.alt_text || ""} onChange={e => setForm({ ...form, alt_text: e.target.value })} placeholder="Describe what is shown" />
            </label>
            <label>Caption
              <textarea rows={4} value={form.caption || ""} onChange={e => setForm({ ...form, caption: e.target.value })} placeholder="Add a caption for the photograph" />
            </label>
            <label className="publishToggle">
              <input type="checkbox" checked={!!form.is_published} onChange={e => setForm({ ...form, is_published: e.target.checked })} />
              Publish immediately on the public website
            </label>
            <button className="primaryButton" disabled={busy}>{busy ? "Saving..." : "Save photograph"}</button>
          </form>
          <p className="uploadHint">Every selected photograph is automatically converted to WebP before upload to the private Neon Gallery bucket. Select multiple JPG, JPEG, PNG or WebP photographs together. Original files can be up to 100 MB; images are resized to a maximum 2560-pixel edge and encoded at 84% quality to reduce storage and loading time.</p>
        </section>

        <section className="panel libraryPanel">
          <div className="libraryHeading">
            <div><h2>Gallery library</h2><p>{photos.length} photograph{photos.length === 1 ? "" : "s"} recorded</p></div>
            <button className="refreshButton" onClick={loadPhotos} disabled={loading}><RefreshCw size={15} /> Refresh</button>
          </div>

          {loading ? <div className="emptyState">Loading gallery...</div> : photos.length === 0 ? (
            <div className="emptyState"><Camera size={30} /><strong>No photographs yet</strong><span>Saved photographs will appear here.</span></div>
          ) : (
            <div className="photoGrid">
              {photos.map((photo, index) => (
                <article className="photoCard" key={photo.id ?? index}>
                  <div className="photoFrame">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.image_url} alt={photo.alt_text || photo.title || "Church gallery photograph"} />
                    <span className={photo.is_published ? "status published" : "status draft"}>{photo.is_published ? "Published" : "Draft"}</span>
                  </div>
                  <div className="photoInfo">
                    <strong>{photo.title || "Untitled photograph"}</strong>
                    <p>{photo.caption || photo.alt_text || "No caption added."}</p>
                    <div className="photoActions">
                      <a href={photo.image_url} target="_blank" rel="noreferrer">View image <ExternalLink size={13} /></a>
                      <button disabled={busy || !photo.id} onClick={() => setPublished(photo, !photo.is_published)}>
                        {photo.is_published ? <><EyeOff size={14} /> Unpublish</> : <><Eye size={14} /> Publish</>}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <style jsx>{`
        .galleryPage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}
        .galleryHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}
        .backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}
        .departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
        .galleryHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}
        .eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}
        .galleryHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.galleryHero h1 em{font-style:normal;color:#a8e3b8}
        .galleryHero p{max-width:600px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroCamera{color:#c5efd0;margin:0 3%}
        .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.successNotice{background:#e4f4e8;color:#23623a}.errorNotice{background:#fff0ed;color:#a33b2b}
        .galleryLayout{display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);gap:20px;align-items:start}
        .panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px}
        .panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}.panelHeading h2,.libraryHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p,.libraryHeading p{font-size:12px;color:#718778;margin:5px 0 0}
        .galleryForm{display:grid;gap:15px;margin-top:22px}.galleryForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
        .galleryForm input:not([type=checkbox]),.galleryForm textarea{width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:11px 12px;font:inherit;font-size:13px;color:#183c27;background:#fff;outline:none}
        .galleryForm input:focus,.galleryForm textarea:focus{border-color:#41915c;box-shadow:0 0 0 3px #41915c18}
        .publishToggle{display:flex!important;grid-template-columns:18px 1fr;align-items:center;gap:9px!important;font-weight:500!important}
        .primaryButton{border:0;border-radius:9px;background:#176b3a;color:white;padding:12px;font-weight:700;cursor:pointer}.primaryButton:disabled{opacity:.6}
        .uploadPreviewList{display:grid;gap:9px}.uploadPreview{border:1px solid #dce9df;border-radius:10px;overflow:hidden;background:#f4f8f4}.uploadPreview img{display:block;width:100%;max-height:220px;object-fit:contain}.uploadPreview span{display:block;padding:8px 10px;font-size:11px;color:#52705a}.galleryForm input[type=file]{width:100%;font-size:12px}.uploadHint{font-size:11px;line-height:1.6;color:#829287;margin:15px 0 0}
        .libraryHeading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:20px}
        .refreshButton{display:flex;align-items:center;gap:7px;background:#f0f7f1;border:1px solid #dce9df;color:#28623b;padding:8px 11px;border-radius:8px;font-size:12px;cursor:pointer}
        .emptyState{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#7b9080;font-size:12px}.emptyState strong{color:#355d40;font-size:14px}
        .photoGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:15px}
        .photoCard{border:1px solid #e0eae2;border-radius:12px;overflow:hidden;min-width:0}.photoFrame{height:150px;background:#edf4ee;position:relative}
        .photoFrame img{width:100%;height:100%;object-fit:cover}.status{position:absolute;top:9px;left:9px;padding:5px 8px;border-radius:20px;font-size:10px;font-weight:800}
        .published{background:#e1f3e5;color:#23623a}.draft{background:#f2eee1;color:#78632b}
        .photoInfo{padding:12px}.photoInfo strong{font-size:13px}.photoInfo p{font-size:11px;line-height:1.5;color:#718778;min-height:32px}
        .photoActions{display:flex;justify-content:space-between;align-items:center;gap:8px}.photoActions a,.photoActions button{display:flex;align-items:center;gap:5px;font-size:11px;text-decoration:none;color:#267343;background:none;border:0;padding:4px 0;cursor:pointer}
        .photoActions button:disabled{opacity:.4;cursor:not-allowed}
        @media(max-width:850px){.galleryLayout{grid-template-columns:1fr}.uploadPanel{max-width:none}}
        @media(max-width:550px){.galleryPage{padding:0 16px 35px}.galleryHero{padding:25px 22px}.heroCamera{display:none}.departmentTag{font-size:8px}.panel{padding:17px}}
      `}</style>
    </main>
  );
}
