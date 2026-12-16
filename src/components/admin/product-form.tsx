"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { saveProduct } from "@/lib/admin/product-actions";
import { MAX_PHOTOS, productSchema, type ProductInput } from "@/lib/admin/product-schema";
import { CONDITION_LABELS } from "@/lib/catalogue/conditions";
import { compressToWebp } from "@/lib/image/compress";
import { createClient } from "@/lib/supabase/client";

type Photo = { path: string; url: string };
type Props = {
  productId?: string;
  categories: { id: string; name: string }[];
  defaults?: Omit<ProductInput, "images" | "id" | "price"> & { price: string };
  photos?: Photo[];
  editing?: boolean;
};

const selectClass =
  "h-btn rounded-ds bg-surface border-line w-full border px-4 text-base aria-[invalid=true]:border-danger";

export function ProductForm({
  productId: givenId,
  categories,
  defaults,
  photos = [],
  editing,
}: Props) {
  const router = useRouter();
  const [productId] = useState(() => givenId ?? crypto.randomUUID());
  const fileInput = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<Photo[]>(photos);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      id: productId,
      name: "",
      categoryId: "",
      size: "",
      condition: "bon",
      price: "",
      description: "",
      ...defaults,
      images: photos.map((p) => p.path),
    },
  });

  function syncImages(next: Photo[]) {
    setImages(next);
    setValue(
      "images",
      next.map((p) => p.path),
      { shouldValidate: true },
    );
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setMessage(null);
    setUploading(true);
    const supabase = createClient();
    const added: Photo[] = [];
    try {
      for (const file of Array.from(files).slice(0, MAX_PHOTOS - images.length)) {
        const blob = await compressToWebp(file);
        const path = `${productId}/${crypto.randomUUID()}.webp`;
        const { error } = await supabase.storage
          .from("product-images")
          .upload(path, blob, { contentType: "image/webp", upsert: false });
        if (error) throw new Error("Envoi de la photo impossible");
        added.push({ path, url: URL.createObjectURL(blob) });
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Envoi de la photo impossible");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
      if (added.length > 0) syncImages([...images, ...added]);
    }
  }

  function makeMain(index: number) {
    const next = [...images];
    const [photo] = next.splice(index, 1);
    syncImages([photo, ...next]);
  }

  const onSubmit = handleSubmit((values) => {
    setMessage(null);
    startTransition(async () => {
      const result = await saveProduct(values);
      if (result.error) {
        for (const [name, msg] of Object.entries(result.fieldErrors ?? {})) {
          setError(name as keyof ProductInput, { message: msg });
        }
        setMessage(result.error);
        return;
      }
      router.push("/admin/articles");
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <section className="rounded-ds border-line bg-surface flex flex-col gap-5 border p-6">
          <h2 className="font-display text-3xl uppercase">Informations</h2>
          <Field
            label="Nom"
            placeholder="Veste workwear olive"
            error={errors.name?.message}
            {...register("name")}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="categoryId" className="text-base font-semibold">
                Catégorie
              </label>
              <select
                id="categoryId"
                className={selectClass}
                aria-invalid={errors.categoryId ? true : undefined}
                {...register("categoryId")}
              >
                <option value="">Choisir…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p role="alert" className="text-danger text-sm">
                  {errors.categoryId.message}
                </p>
              )}
            </div>
            <Field
              label="Taille"
              placeholder="M"
              error={errors.size?.message}
              {...register("size")}
            />
            <div className="flex flex-col gap-2">
              <label htmlFor="condition" className="text-base font-semibold">
                État
              </label>
              <select id="condition" className={selectClass} {...register("condition")}>
                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <Field
              label="Prix (FCFA)"
              inputMode="numeric"
              placeholder="14 500"
              error={errors.price?.message}
              {...register("price")}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="description" className="text-base font-semibold">
              Description
            </label>
            <textarea
              id="description"
              rows={5}
              className="rounded-ds bg-surface border-line w-full border p-4 text-base"
              {...register("description")}
            />
            {errors.description && (
              <p role="alert" className="text-danger text-sm">
                {errors.description.message}
              </p>
            )}
          </div>
        </section>

        <section className="rounded-ds border-line bg-surface flex h-fit flex-col gap-4 border p-6">
          <h2 className="font-display text-3xl uppercase">Photos</h2>
          <p className="text-muted">La première photo devient l’image principale.</p>
          <ul className="grid grid-cols-2 gap-3">
            {images.map((photo, i) => (
              <li key={photo.path} className="flex flex-col gap-2">
                <div className="rounded-ds bg-cream relative aspect-[4/5] overflow-hidden">
                  <Image
                    src={photo.url}
                    alt={`Photo ${i + 1}${i === 0 ? " (principale)" : ""}`}
                    fill
                    sizes="160px"
                    unoptimized={photo.url.startsWith("blob:")}
                    className="object-cover"
                  />
                </div>
                <div className="flex gap-2 text-sm font-semibold">
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => makeMain(i)}
                      className="text-brown underline"
                    >
                      Principale
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => syncImages(images.filter((_, j) => j !== i))}
                    className="text-danger underline"
                  >
                    Retirer
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => onFiles(e.target.files)}
            aria-label="Choisir des photos"
          />
          <Button
            type="button"
            variant="outline"
            disabled={uploading || images.length >= MAX_PHOTOS}
            onClick={() => fileInput.current?.click()}
          >
            {uploading
              ? "Compression en cours…"
              : images.length === 0
                ? "Ajouter une photo"
                : "Ajouter une photo de détail"}
          </Button>
          <p className="text-muted text-sm">
            Compressées automatiquement · Format 4:5 · {MAX_PHOTOS} photos maximum
          </p>
          {errors.images && (
            <p role="alert" className="text-danger text-sm">
              {errors.images.message}
            </p>
          )}
        </section>
      </div>

      {message && (
        <p role="alert" className="text-danger text-sm">
          {message}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <ButtonLink href="/admin/articles" variant="outline" className="w-auto">
          Annuler
        </ButtonLink>
        <Button type="submit" disabled={pending || uploading} className="w-auto">
          {pending
            ? "Enregistrement…"
            : editing
              ? "Enregistrer les modifications"
              : "Enregistrer l’article"}
        </Button>
      </div>
    </form>
  );
}
