import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Button,
  Card,
  Checkbox,
  Code,
  Container,
  Flex,
  Heading,
  Select,
  Spinner,
  Stack,
  Text,
  TextInput,
} from '@sanity/ui';
import { Icon } from '@sanity/icons';
import { useClient } from 'sanity';
import { PHOTO_CATEGORIES } from '../categories';
import { COUNTRY_OPTIONS } from '../countries';

const API_VERSION = '2025-01-01';

type Progress =
  | { status: 'idle' }
  | { status: 'uploading'; done: number; total: number }
  | { status: 'done'; created: number; failed: string[] }
  | { status: 'error'; message: string };

export default function BulkUploadTool() {
  const client = useClient({ apiVersion: API_VERSION });
  const inputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [subcategory, setSubcategory] = useState('');
  const [knownSubcategories, setKnownSubcategories] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [country, setCountry] = useState('');
  const [location, setLocation] = useState('');
  const [camera, setCamera] = useState('Nikon D7200');
  const [lens, setLens] = useState('');
  const [aperture, setAperture] = useState('');
  const [speed, setSpeed] = useState('');
  const [iso, setIso] = useState('');
  const [progress, setProgress] = useState<Progress>({ status: 'idle' });

  // Istniejące podkategorie jako podpowiedzi — wpisywane identycznie łączą zdjęcia w jedną grupę
  useEffect(() => {
    client
      .fetch<string[]>(`array::unique(*[_type == "photo" && defined(subcategory)].subcategory)`)
      .then((names) => setKnownSubcategories(names.filter(Boolean).sort((a, b) => a.localeCompare(b, 'pl'))))
      .catch(() => undefined);
  }, [client]);

  const isUploading = progress.status === 'uploading';
  const canSubmit = files.length > 0 && title.trim().length >= 2 && categories.length > 0 && !isUploading;

  const toggleCategory = (value: string) =>
    setCategories((prev) => (prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value]));

  const handleSubmit = useCallback(async () => {
    const failed: string[] = [];
    let created = 0;
    setProgress({ status: 'uploading', done: 0, total: files.length });

    try {
      for (const [index, file] of files.entries()) {
        try {
          const asset = await client.assets.upload('image', file, {
            filename: file.name,
            extract: ['exif', 'location'],
          });

          const gps = (asset.metadata as { location?: { lat: number; lng: number } } | undefined)?.location;
          const exif = Object.fromEntries(
            Object.entries({ camera, lens, aperture, speed, iso }).filter(([, v]) => v.trim() !== ''),
          );

          // Szkic (drafts.), żeby każde zdjęcie można było jeszcze edytować i opublikować osobno
          // albo hurtowo przez „Publikuj wszystko”.
          await client.create({
            _id: `drafts.${crypto.randomUUID()}`,
            _type: 'photo',
            title: title.trim(),
            image: { _type: 'image', asset: { _type: 'reference', _ref: asset._id } },
            category: categories,
            ...(subcategory.trim() ? { subcategory: subcategory.trim() } : {}),
            featured,
            ...(country ? { country } : {}),
            ...(location.trim() ? { location: location.trim() } : {}),
            ...(gps ? { coordinates: { _type: 'geopoint', lat: gps.lat, lng: gps.lng } } : {}),
            ...(Object.keys(exif).length ? { exif } : {}),
          });
          created += 1;
        } catch {
          failed.push(file.name);
        }
        setProgress({ status: 'uploading', done: index + 1, total: files.length });
      }

      setProgress({ status: 'done', created, failed });
      if (created > 0) {
        setFiles([]);
        if (inputRef.current) inputRef.current.value = '';
      }
    } catch (error) {
      setProgress({ status: 'error', message: error instanceof Error ? error.message : 'Nieznany błąd' });
    }
  }, [client, files, title, categories, subcategory, featured, country, location, camera, lens, aperture, speed, iso]);

  return (
    <Container width={1} padding={4}>
      <Stack space={4}>
        <Heading size={2}>Wgraj wiele zdjęć</Heading>
        <Text muted size={2}>
          Wszystkie wybrane zdjęcia dostaną ten sam tytuł i te same ustawienia. Powstaną jako szkice
          typu „Zdjęcie”, więc każde możesz potem osobno edytować i opublikować (albo użyć „Publikuj wszystko”).
        </Text>

        <Card padding={4} radius={3} shadow={1}>
          <Stack space={4}>
            <Stack space={2}>
              <Text size={1} weight="semibold">Pliki zdjęć</Text>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                disabled={isUploading}
                onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              />
              {files.length > 0 ? <Text size={1} muted>Wybrano: {files.length}</Text> : null}
            </Stack>

            <Stack space={2}>
              <Text size={1} weight="semibold">Tytuł zdjęć</Text>
              <TextInput value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
            </Stack>

            <Stack space={3}>
              <Text size={1} weight="semibold">Kategorie</Text>
              {PHOTO_CATEGORIES.map((c) => (
                <Flex key={c.value} align="center" gap={2}>
                  <Checkbox
                    id={`bulk-cat-${c.value}`}
                    checked={categories.includes(c.value)}
                    onChange={() => toggleCategory(c.value)}
                  />
                  <Text as="label" htmlFor={`bulk-cat-${c.value}`} size={1}>{c.title}</Text>
                </Flex>
              ))}
            </Stack>

            <Stack space={2}>
              <Text size={1} weight="semibold">Podkategoria (opcjonalnie)</Text>
              <TextInput
                list="bulk-subcategories"
                placeholder="np. Ślub Kuby"
                value={subcategory}
                onChange={(e) => setSubcategory(e.currentTarget.value)}
              />
              <datalist id="bulk-subcategories">
                {knownSubcategories.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </Stack>

            <Flex align="center" gap={2}>
              <Checkbox id="bulk-featured" checked={featured} onChange={(e) => setFeatured(e.currentTarget.checked)} />
              <Text as="label" htmlFor="bulk-featured" size={1}>Wyróżnione (strona główna)</Text>
            </Flex>

            <Stack space={2}>
              <Text size={1} weight="semibold">Kraj</Text>
              <Select value={country} onChange={(e) => setCountry(e.currentTarget.value)}>
                <option value="">— brak —</option>
                {COUNTRY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.title}</option>
                ))}
              </Select>
            </Stack>

            <Stack space={2}>
              <Text size={1} weight="semibold">Lokalizacja (miasto / region)</Text>
              <TextInput value={location} onChange={(e) => setLocation(e.currentTarget.value)} />
            </Stack>

            <Stack space={2}>
              <Text size={1} weight="semibold">Dane sprzętowe (EXIF)</Text>
              <TextInput placeholder="Aparat" value={camera} onChange={(e) => setCamera(e.currentTarget.value)} />
              <TextInput placeholder="Obiektyw" value={lens} onChange={(e) => setLens(e.currentTarget.value)} />
              <TextInput placeholder="Przysłona (np. f/1.8)" value={aperture} onChange={(e) => setAperture(e.currentTarget.value)} />
              <TextInput placeholder="Czas migawki (np. 1/500s)" value={speed} onChange={(e) => setSpeed(e.currentTarget.value)} />
              <TextInput placeholder="ISO" value={iso} onChange={(e) => setIso(e.currentTarget.value)} />
            </Stack>

            <Text size={1} muted>
              Dokładny pin na mapie zostanie ustawiony automatycznie ze zdjęć, które mają GPS w EXIF.
            </Text>

            <Button
              icon={<Icon symbol="upload" />}
              text={isUploading ? 'Wgrywanie…' : `Wgraj ${files.length || ''} ${files.length === 1 ? 'zdjęcie' : 'zdjęć'}`.replace('  ', ' ')}
              tone="primary"
              disabled={!canSubmit}
              onClick={handleSubmit}
            />
          </Stack>
        </Card>

        {progress.status === 'uploading' ? (
          <Flex align="center" gap={2}>
            <Spinner muted />
            <Text muted size={1}>Wgrano {progress.done} z {progress.total}…</Text>
          </Flex>
        ) : null}

        {progress.status === 'done' ? (
          <Card padding={3} radius={2} tone={progress.failed.length ? 'caution' : 'positive'}>
            <Stack space={2}>
              <Text size={1}>
                Utworzono {progress.created} {progress.created === 1 ? 'szkic zdjęcia' : 'szkiców zdjęć'}. Znajdziesz je
                w sekcji „Zdjęcie”.
              </Text>
              {progress.failed.length ? (
                <Text size={1}>Nie udało się wgrać: {progress.failed.join(', ')}</Text>
              ) : null}
            </Stack>
          </Card>
        ) : null}

        {progress.status === 'error' ? (
          <Card padding={3} radius={2} tone="critical">
            <Code size={1}>{progress.message}</Code>
          </Card>
        ) : null}
      </Stack>
    </Container>
  );
}
