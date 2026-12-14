import { useMemo, useState } from 'react';
import { Box, Button, Card, Checkbox, Flex, Stack, Text, TextInput } from '@sanity/ui';
import { Icon } from '@sanity/icons';
import { set, unset, type ArrayOfPrimitivesInputProps } from 'sanity';
import { COUNTRY_OPTIONS } from '../countries';

// Szukanie bez względu na wielkość liter i polskie znaki (ł nie rozkłada się w NFD)
const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * Wyszukiwarka krajów z tickami (multiselect) — zamiast jednej długiej listy checkboxów.
 */
export default function CountryMultiSelectInput(props: ArrayOfPrimitivesInputProps) {
  const { value, onChange, readOnly } = props;
  const selected = (value as string[] | undefined) ?? [];
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return COUNTRY_OPTIONS.filter((option) => !q || normalize(option.title).includes(q));
  }, [query]);

  const toggle = (country: string) => {
    const next = selected.includes(country) ? selected.filter((c) => c !== country) : [...selected, country];
    onChange(next.length ? set(next) : unset());
  };

  return (
    <Stack space={3}>
      {selected.length > 0 ? (
        <Flex gap={2} wrap="wrap">
          {selected.map((country) => (
            <Button
              key={country}
              mode="ghost"
              tone="primary"
              fontSize={1}
              padding={2}
              text={`${country} ✕`}
              disabled={readOnly}
              onClick={() => toggle(country)}
            />
          ))}
        </Flex>
      ) : null}

      <TextInput
        icon={<Icon symbol="search" />}
        placeholder="Szukaj kraju…"
        value={query}
        disabled={readOnly}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />

      <Card border radius={2} style={{ maxHeight: 280, overflowY: 'auto' }}>
        {visible.length === 0 ? (
          <Box padding={3}>
            <Text size={1} muted>Brak krajów pasujących do „{query}”.</Text>
          </Box>
        ) : (
          <Stack>
            {visible.map((option) => {
              const id = `country-${option.value}`;
              return (
                <Flex key={option.value} as="label" htmlFor={id} align="center" gap={3} padding={2} style={{ cursor: 'pointer' }}>
                  <Checkbox
                    id={id}
                    checked={selected.includes(option.value)}
                    disabled={readOnly}
                    onChange={() => toggle(option.value)}
                  />
                  <Text size={1}>{option.title}</Text>
                </Flex>
              );
            })}
          </Stack>
        )}
      </Card>
    </Stack>
  );
}
