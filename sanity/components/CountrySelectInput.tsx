import { useMemo, useState } from 'react';
import { Box, Button, Card, Checkbox, Flex, Stack, Text, TextInput } from '@sanity/ui';
import { Icon } from '@sanity/icons';
import { set, unset, type StringInputProps } from 'sanity';
import { COUNTRY_OPTIONS } from '../countries';

// Szukanie bez względu na wielkość liter i polskie znaki (ł nie rozkłada się w NFD)
const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * Wyszukiwarka krajów z tickiem — wybór jednego kraju (pole „Kraj” przy zdjęciu).
 */
export default function CountrySelectInput(props: StringInputProps) {
  const { value, onChange, readOnly } = props;
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return COUNTRY_OPTIONS.filter((option) => !q || normalize(option.title).includes(q));
  }, [query]);

  const select = (country: string) => {
    // Ponowne kliknięcie zaznaczonego kraju czyści pole
    onChange(value === country ? unset() : set(country));
  };

  return (
    <Stack space={3}>
      {value ? (
        <Flex gap={2}>
          <Button
            mode="ghost"
            tone="primary"
            fontSize={1}
            padding={2}
            text={`${value} ✕`}
            disabled={readOnly}
            onClick={() => onChange(unset())}
          />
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
              const id = `photo-country-${option.value}`;
              return (
                <Flex key={option.value} as="label" htmlFor={id} align="center" gap={3} padding={2} style={{ cursor: 'pointer' }}>
                  <Checkbox
                    id={id}
                    checked={value === option.value}
                    disabled={readOnly}
                    onChange={() => select(option.value)}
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
