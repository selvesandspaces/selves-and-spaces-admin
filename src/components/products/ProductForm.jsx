'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, ArrowLeft, Plus, X, ImagePlus, Upload, ChevronUp, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';
import { parseDetailText, serializeDetailText, MAX_PARAGRAPH } from '@/lib/detailText';
import {
  createProductAction,
  updateProductAction,
  uploadProductImageAction,
  deleteProductImageAction,
  deleteProductAction,
} from '@/lib/actions/productActions';

// Limits mirror the API (ProductCreate / DetailIn).
const MAX_DETAILS = 50;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

let seq = 0;
// A section's text is an optional intro plus bullet points; detailText.js (de)serialises it.
const newDetail = (d = {}) => {
  const { intro, items } = parseDetailText(d.paragraph ?? '');
  return { key: `d_${seq++}`, title: d.title ?? '', subtitle: d.subtitle ?? '', intro, items };
};

export default function ProductForm({ initialProduct }) {
  const isEdit = !!initialProduct;
  const router = useRouter();

  const [form, setForm] = useState({
    title: initialProduct?.title ?? '',
    amount: initialProduct?.amount ?? '',
    description: initialProduct?.description ?? '',
  });
  const [details, setDetails] = useState(() => (initialProduct?.details ?? []).map(newDetail));
  const [errors, setErrors] = useState({});

  // Images already saved on the server (can be deleted) and new files queued for upload.
  const [savedImages, setSavedImages] = useState(initialProduct?.images ?? []);
  const [newImages, setNewImages] = useState([]); // [{ id, file, src }]
  const [imageNotice, setImageNotice] = useState(null);
  const [imageToDelete, setImageToDelete] = useState(null); // saved image awaiting confirmation
  const [confirmingProductDelete, setConfirmingProductDelete] = useState(false);
  const [busyDelete, setBusyDelete] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const fileRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [success, setSuccess] = useState(null);

  function handleChange(field, value) {
    setForm((p) => ({ ...p, [field]: value }));
    setErrors((p) => ({ ...p, [field]: undefined }));
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required.';
    else if (form.title.trim().length > 200) e.title = 'Title must be 200 characters or fewer.';
    if (form.amount === '' || isNaN(form.amount) || Number(form.amount) < 0)
      e.amount = 'Enter a valid price (0 or more).';
    if (form.description.length > 10000) e.description = 'Description is too long (max 10,000 characters).';
    const badDetail = details.findIndex((d) => !d.title.trim() || !serializeDetailText(d));
    if (badDetail !== -1) e.details = `Section ${badDetail + 1} needs a title and some text or points.`;
    if (details.some((d) => d.subtitle.length > 200)) e.details = 'Subtitles must be 200 characters or fewer.';
    if (details.some((d) => serializeDetailText(d).length > MAX_PARAGRAPH))
      e.details = `A section's text and points must total ${MAX_PARAGRAPH.toLocaleString()} characters or fewer.`;
    return e;
  }

  // ── Detail sections ──────────────────────────────────────────
  function updateDetail(key, field, value) {
    setDetails((p) => p.map((d) => (d.key === key ? { ...d, [field]: value } : d)));
    setErrors((p) => ({ ...p, details: undefined }));
  }
  function moveDetail(idx, dir) {
    setDetails((p) => {
      const n = [...p];
      const j = idx + dir;
      if (j < 0 || j >= n.length) return p;
      [n[idx], n[j]] = [n[j], n[idx]];
      return n;
    });
  }

  // ── Images ───────────────────────────────────────────────────
  function handleFiles(files) {
    const rejected = [];
    const accepted = [];
    Array.from(files).forEach((f) => {
      if (!f.type.startsWith('image/')) rejected.push(`${f.name} is not an image`);
      else if (f.size > MAX_IMAGE_BYTES) rejected.push(`${f.name} is larger than 5 MB`);
      else accepted.push(f);
    });
    setImageNotice(rejected.length ? rejected.join('; ') + '.' : null);
    accepted.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) =>
        setNewImages((p) => [...p, { id: `img_${seq++}`, file, src: e.target.result }]);
      reader.readAsDataURL(file);
    });
  }

  async function removeSavedImage() {
    setBusyDelete(true);
    setDeleteError(null);
    const res = await deleteProductImageAction(initialProduct.id, imageToDelete.id);
    setBusyDelete(false);
    if (res.ok) {
      setSavedImages((p) => p.filter((i) => i.id !== imageToDelete.id));
      setImageToDelete(null);
    } else {
      setDeleteError(res.error);
    }
  }

  async function removeProduct() {
    setBusyDelete(true);
    setDeleteError(null);
    const res = await deleteProductAction(initialProduct.id);
    if (res.ok) {
      router.push('/products');
    } else {
      setBusyDelete(false);
      setDeleteError(res.error);
    }
  }

  function closeDeleteDialogs() {
    setImageToDelete(null);
    setConfirmingProductDelete(false);
    setDeleteError(null);
  }

  // ── Submit ────────────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setSubmitting(true);
    setSubmitError(null);

    const payload = {
      title: form.title,
      amount: form.amount,
      description: form.description,
      details: details.map((d) => ({
        title: d.title,
        subtitle: d.subtitle,
        paragraph: serializeDetailText(d),
      })),
    };

    const saved = isEdit
      ? await updateProductAction(initialProduct.id, payload)
      : await createProductAction(payload);

    if (!saved.ok) {
      setSubmitError(saved.error);
      setSubmitting(false);
      return;
    }

    // The API takes one image per request. Report any that fail rather than losing the product.
    const uploaded = [];
    const failedImages = [];
    for (const img of newImages) {
      const fd = new FormData();
      fd.append('file', img.file);
      const res = await uploadProductImageAction(saved.data.id, fd);
      if (res.ok) uploaded.push(res.data);
      else failedImages.push({ img, error: res.error });
    }

    // Keep the form in step with the server: uploaded images become "saved", failed ones stay queued.
    setSavedImages((p) => [...p, ...uploaded]);
    setNewImages(failedImages.map((f) => f.img));
    router.refresh();

    setSuccess({
      title: saved.data.title,
      uploaded: uploaded.length,
      failed: failedImages.map((f) => `${f.img.file.name}: ${f.error}`),
    });
    setSubmitting(false);
  }

  function reset() {
    if (!isEdit) {
      setForm({ title: '', amount: '', description: '' });
      setDetails([]);
    }
    setNewImages([]);
    setSavedImages([]);
    setImageNotice(null);
    setSuccess(null);
    setSubmitError(null);
  }

  // ── Success screen ────────────────────────────────────────────
  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="bg-success-soft border border-success/30 rounded-xl p-8 text-center space-y-4"
      >
        <div className="w-14 h-14 bg-success/20 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-7 h-7 text-success" />
        </div>
        <div>
          <h3 className="t-card-title">
            {isEdit ? 'Product Updated!' : 'Product Added!'}
          </h3>
          <p className="text-sm text-plum-muted mt-1">
            <span className="font-medium text-ink">{success.title}</span> has been saved.
            {success.uploaded > 0 && ` ${success.uploaded} image${success.uploaded > 1 ? 's' : ''} uploaded.`}
          </p>
          {success.failed.length > 0 && (
            <div className="mt-3 text-left text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <p className="font-medium">
                The product was saved, but {success.failed.length} image{success.failed.length > 1 ? 's' : ''} failed to upload:
              </p>
              <ul className="list-disc pl-4 mt-1">
                {success.failed.map((f) => <li key={f}>{f}</li>)}
              </ul>
              <p className="mt-1">Edit the product to try again.</p>
            </div>
          )}
        </div>
        <div className="flex gap-3 justify-center pt-2">
          {isEdit ? (
            <Button variant="secondary" onClick={() => setSuccess(null)}>Keep Editing</Button>
          ) : (
            <Button variant="secondary" onClick={reset}>Add Another</Button>
          )}
          <Link href="/products">
            <Button variant="primary">Back to Products</Button>
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* ── Basics ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <FieldLabel required htmlFor="title">Title</FieldLabel>
          <input id="title" type="text" value={form.title} maxLength={200}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="e.g. Ashwagandha Root Extract"
            className={inputCls(errors.title)} />
          <FieldError>{errors.title}</FieldError>
        </div>

        <div>
          <FieldLabel required htmlFor="amount">Price (INR)</FieldLabel>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-plum-muted text-sm">₹</span>
            <input id="amount" type="number" min="0" step="0.01" value={form.amount}
              onChange={(e) => handleChange('amount', e.target.value)}
              placeholder="0.00"
              className={cn(inputCls(errors.amount), 'pl-7')} />
          </div>
          <FieldError>{errors.amount}</FieldError>
        </div>

        <div className="md:col-span-2">
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <textarea id="description" rows={3} value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Describe the product…"
            className={cn(inputCls(errors.description), 'resize-none')} />
          <FieldError>{errors.description}</FieldError>
        </div>
      </div>

      {/* ── Detail sections ── */}
      <div className="border border-lilac/30 rounded-xl overflow-hidden">
        <div className="bg-mist/60 px-4 py-3 border-b border-lilac/30 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-ink">Product details</p>
            <p className="text-xs text-plum-muted mt-0.5">
              Sections shown on the product page, each with a title, optional subtitle, text and bullet points (up to {MAX_DETAILS}).
            </p>
          </div>
          <button type="button"
            onClick={() => setDetails((p) => [...p, newDetail()])}
            disabled={details.length >= MAX_DETAILS}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-lilac/40 rounded-lg text-plum-muted hover:bg-mist transition-colors disabled:opacity-40">
            <Plus className="w-4 h-4" /> Add section
          </button>
        </div>
        <div className="p-4 space-y-3">
          <AnimatePresence initial={false}>
            {details.length === 0 && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="text-sm text-plum-muted text-center py-6">
                No detail sections yet.
              </motion.p>
            )}
            {details.map((d, idx) => (
              <motion.div key={d.key}
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                className="bg-white border border-lilac/30 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-plum-muted uppercase tracking-wider">Section {idx + 1}</span>
                  <div className="flex items-center gap-1 text-plum-muted">
                    <button type="button" onClick={() => moveDetail(idx, -1)} disabled={idx === 0}
                      className="p-1 hover:text-ink disabled:opacity-30" aria-label="Move up">
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => moveDetail(idx, 1)} disabled={idx === details.length - 1}
                      className="p-1 hover:text-ink disabled:opacity-30" aria-label="Move down">
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setDetails((p) => p.filter((x) => x.key !== d.key))}
                      className="p-1 hover:text-red-700" aria-label="Remove section">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <input type="text" value={d.title} maxLength={200}
                  onChange={(e) => updateDetail(d.key, 'title', e.target.value)}
                  placeholder="Title" className={subInputCls} />
                <input type="text" value={d.subtitle} maxLength={200}
                  onChange={(e) => updateDetail(d.key, 'subtitle', e.target.value)}
                  placeholder="Subtitle (optional)" className={subInputCls} />
                <textarea rows={2} value={d.intro} maxLength={MAX_PARAGRAPH}
                  onChange={(e) => updateDetail(d.key, 'intro', e.target.value)}
                  placeholder="Text (optional if you add points)" className={cn(subInputCls, 'resize-none')} />

                <div className="space-y-2 pt-1">
                  {d.items.map((item, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0 mx-1.5" />
                      <input type="text" value={item}
                        onChange={(e) => updateDetail(d.key, 'items', d.items.map((x, j) => (j === i ? e.target.value : x)))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            updateDetail(d.key, 'items', [...d.items.slice(0, i + 1), '', ...d.items.slice(i + 1)]);
                          }
                        }}
                        placeholder="Point" aria-label={`Point ${i + 1}`} className={cn(subInputCls, 'flex-1')} />
                      <button type="button"
                        onClick={() => updateDetail(d.key, 'items', d.items.filter((_, j) => j !== i))}
                        className="text-plum-muted hover:text-red-700 transition-colors" aria-label={`Remove point ${i + 1}`}>
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  <button type="button"
                    onClick={() => updateDetail(d.key, 'items', [...d.items, ''])}
                    className="text-xs text-brand hover:text-plum flex items-center gap-1 transition-colors">
                    <Plus className="w-3 h-3" /> Add point
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <FieldError>{errors.details}</FieldError>
        </div>
      </div>

      {/* ── Images ── */}
      <div className="border border-lilac/30 rounded-xl overflow-hidden">
        <div className="bg-mist/60 px-4 py-3 border-b border-lilac/30 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-ink">Product images</p>
            <p className="text-xs text-plum-muted mt-0.5">Images only, up to 5 MB each. New images upload when you save.</p>
          </div>
          <button type="button" onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-lilac/40 rounded-lg text-plum-muted hover:bg-mist transition-colors">
            <ImagePlus className="w-4 h-4" /> Add images
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
            onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }} />
        </div>

        <div className="p-4 space-y-3">
          {savedImages.length === 0 && newImages.length === 0 ? (
            <div
              className="border-2 border-dashed border-lilac/30 rounded-lg p-8 text-center cursor-pointer hover:border-brand/50 transition-colors"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}>
              <Upload className="w-6 h-6 text-plum-muted mx-auto mb-2" />
              <p className="text-sm text-plum-muted">Drop images here or click to browse</p>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {savedImages.map((img) => (
                <div key={img.id} className="relative group aspect-square rounded-lg overflow-hidden border border-lilac/30 bg-lilac/10">
                  <Image src={img.url} alt="" fill sizes="140px" className="object-cover" />
                  <button type="button" onClick={() => setImageToDelete(img)}
                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Delete image">
                    <X className="w-3 h-3" />
                  </button>
                  <span className="absolute bottom-1 right-1 text-xs bg-black/50 text-white px-1.5 py-0.5 rounded">saved</span>
                </div>
              ))}
              <AnimatePresence>
                {newImages.map((img) => (
                  <motion.div key={img.id}
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                    className="relative group aspect-square rounded-lg overflow-hidden border border-brand/40">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local data-URL preview, nothing to optimise */}
                    <img src={img.src} alt={img.file.name} className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setNewImages((p) => p.filter((x) => x.id !== img.id))}
                      className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Remove image">
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
                <motion.button type="button" onClick={() => fileRef.current?.click()}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="aspect-square rounded-lg border-2 border-dashed border-lilac/30 flex items-center justify-center hover:border-brand/50 transition-colors">
                  <Plus className="w-5 h-5 text-plum-muted" />
                </motion.button>
              </AnimatePresence>
            </div>
          )}
          {imageNotice && <p className="text-xs text-red-700">{imageNotice}</p>}
        </div>
      </div>

      {/* ── Error banner ── */}
      <AnimatePresence>
        {submitError && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
            {submitError}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Actions ── */}
      <div className="flex gap-3 pt-1">
        <Link href="/products">
          <Button variant="ghost" type="button">
            <ArrowLeft className="w-4 h-4" />
            Cancel
          </Button>
        </Link>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Update Product' : 'Save Product'}
        </Button>
      </div>

      {isEdit && (
        <div className="border border-red-200 bg-red-50/40 rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-ink">Delete this product</p>
            <p className="text-xs text-plum-muted mt-0.5">
              Removes the product, its details and its images. Past orders keep their record.
            </p>
          </div>
          <Button type="button" variant="danger" onClick={() => setConfirmingProductDelete(true)}>
            Delete product
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={!!imageToDelete}
        title="Delete this image?"
        confirmLabel="Delete image"
        danger
        busy={busyDelete}
        error={deleteError}
        onConfirm={removeSavedImage}
        onCancel={closeDeleteDialogs}
      >
        The image is removed from the product straight away. This cannot be undone.
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmingProductDelete}
        title={`Delete “${initialProduct?.title ?? ''}”?`}
        confirmLabel="Delete product"
        danger
        busy={busyDelete}
        error={deleteError}
        onConfirm={removeProduct}
        onCancel={closeDeleteDialogs}
      >
        Its details and images are permanently removed. Past orders keep their record of it.
      </ConfirmDialog>
    </form>
  );
}

// ── Shared helpers ─────────────────────────────────────────────────────────────

const subInputCls =
  'w-full px-3 py-2 text-sm bg-white border border-lilac/50 rounded-lg text-ink placeholder:text-plum-muted focus:outline-none focus:ring-2 focus:ring-brand/60 focus:border-brand transition-all';

function FieldLabel({ children, required, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">
      {children}{required && <span className="text-red-700 ml-0.5">*</span>}
    </label>
  );
}

function FieldError({ children }) {
  return (
    <AnimatePresence>
      {children && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className="text-xs text-red-700 mt-1">{children}</motion.p>
      )}
    </AnimatePresence>
  );
}

function inputCls(error) {
  return cn(
    'w-full px-4 py-2.5 text-sm bg-white border rounded-lg text-ink',
    'placeholder:text-plum-muted focus:outline-none focus:ring-2 transition-all',
    error
      ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
      : 'border-plum-muted/70 focus:ring-brand/60 focus:border-brand'
  );
}
