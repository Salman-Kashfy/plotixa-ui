import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Autocomplete,
  Box,
  CircularProgress,
  InputBase,
  Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import KeyboardCommandKeyIcon from '@mui/icons-material/KeyboardCommandKey';
import { constants, ROUTES } from '../utils/constants';
import { SearchInvoice } from '../services/payment.service';

export interface SearchOption {
  uuid: string;
  type: string;
  label: string;
  customerUuid: string;
  customerName?: string;
}

const DEBOUNCE_MS = 350;

const SearchWrapper = styled('div')(({ theme }) => ({
  position: 'relative',
  borderRadius: 4,
  backgroundColor: theme.palette.action.hover,
  '&:hover': {
    backgroundColor: theme.palette.action.selected,
  },
  '&:focus-within': {
    backgroundColor: theme.palette.action.selected,
  },
  color: theme.palette.text.primary,
  marginRight: theme.spacing(1),
  width: '100%',
  [theme.breakpoints.up('sm')]: {
    marginLeft: theme.spacing(1),
    width: 'auto',
  },
}));

const SearchIconWrapper = styled('div')(({ theme }) => ({
  padding: theme.spacing(0, 1.75),
  height: '100%',
  position: 'absolute',
  insetInlineStart: 0,
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1,
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: 'inherit',
  width: '100%',
  '& .MuiInputBase-input': {
    padding: theme.spacing(0.9, 1, 0.9, 0),
    paddingLeft: `calc(1em + ${theme.spacing(4)})`,
    paddingRight: theme.spacing(4.5),
    transition: theme.transitions.create('width'),
    width: '100%',
    [theme.breakpoints.up('sm')]: {
      width: '14ch',
      '&:focus': {
        width: '18ch',
      },
    },
  },
}));

function mapInvoiceResponseToOptions(response: any): SearchOption[] {
  const payload = response?.data?.data ?? response?.data ?? response;
  const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];

  return rows.map((item: any, index: number) => {
    const customer = item?.customer ?? {};
    const fullName = [customer.firstName, customer.lastName]
      .filter((part) => typeof part === 'string' && part.trim().length > 0)
      .join(' ')
      .trim();

    return {
      uuid: String(item?.uuid ?? item?.id ?? index),
      type: String(item?.type ?? 'invoice'),
      label: String(item?.label ?? item?.formattedInvoiceNo ?? `Invoice #${index + 1}`),
      customerUuid: String(customer?.uuid ?? ''),
      customerName: fullName || undefined,
    };
  });
}

async function fetchSearchOptions(
  query: string,
  signal: AbortSignal,
): Promise<SearchOption[]> {
  const normalized = query.trim();
  if (!normalized || signal.aborted) return [];

  const response: any = await SearchInvoice({
    projectUuid: localStorage.getItem(constants.PROJECT_UUID) || '',
    search: normalized,
  });

  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  if (response?.data?.status === false) {
    return [];
  }

  return mapInvoiceResponseToOptions(response);
}

export function GlobalSearch() {
  const navigate = useNavigate();

  const [inputValue, setInputValue] = useState('');
  const [selectedValue, setSelectedValue] = useState<SearchOption | null>(null);
  const [options, setOptions] = useState<SearchOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [open, setOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const lastNavigatedRef = useRef<{ uuid: string; at: number } | null>(null);

  const resetSearchState = () => {
    activeControllerRef.current?.abort();
    activeControllerRef.current = null;
    requestIdRef.current += 1;
    setInputValue('');
    setSelectedValue(null);
    setOptions([]);
    setLoading(false);
    setHasSearched(false);
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleSelectOption = (option: SearchOption) => {
    const now = Date.now();
    const prev = lastNavigatedRef.current;
    if (prev && prev.uuid === option.uuid && now - prev.at < 250) {
      return;
    }
    lastNavigatedRef.current = { uuid: option.uuid, at: now };

    resetSearchState();
    if (option.customerUuid) {
      navigate(ROUTES.PAYMENT.VIEW(option.label.replace(/\D+/g, ''), option.customerUuid));
    }
  };

  useEffect(() => {
    const trimmed = inputValue.trim();

    if (!trimmed) {
      activeControllerRef.current?.abort();
      activeControllerRef.current = null;
      setOptions([]);
      setLoading(false);
      setHasSearched(false);
      setOpen(false);
      return;
    }

    setHasSearched(false);

    const debounceTimer = window.setTimeout(() => {
      activeControllerRef.current?.abort();

      const controller = new AbortController();
      activeControllerRef.current = controller;
      const currentRequestId = ++requestIdRef.current;

      setLoading(true);
      setOpen(true);

      fetchSearchOptions(trimmed, controller.signal)
        .then((results) => {
          if (currentRequestId !== requestIdRef.current || controller.signal.aborted) return;
          setOptions(results);
          setHasSearched(true);
          setOpen(true);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (currentRequestId !== requestIdRef.current) return;
          setOptions([]);
          setHasSearched(true);
          setOpen(true);
        })
        .finally(() => {
          if (currentRequestId === requestIdRef.current && !controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimer);
    };
  }, [inputValue]);

  useEffect(() => {
    return () => {
      activeControllerRef.current?.abort();
    };
  }, []);

  return (
    <Autocomplete<SearchOption, false, false, false>
      open={open}
      onOpen={() => {
        if (options.length > 0 || hasSearched || loading) setOpen(true);
      }}
      onClose={() => setOpen(false)}
      value={selectedValue}
      inputValue={inputValue}
      popupIcon={false}
      options={options}
      loading={loading}
      filterOptions={(x) => x}
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, value) => option.uuid === value.uuid}
      noOptionsText={loading ? 'Searching...' : 'No results found'}
      slotProps={{
        popper: {
          sx: {
            zIndex: (theme) => theme.zIndex.modal + 1,
            width: { xs: 'calc(100vw - 32px)', sm: 340 },
            maxWidth: 420,
          },
        },
      }}
      onInputChange={(_event, newInputValue, reason) => {
        setInputValue(newInputValue);
        if (reason === 'clear') {
          setSelectedValue(null);
          setOptions([]);
          setHasSearched(false);
          setOpen(false);
        }
      }}
      onChange={(_event, newValue) => {
        if (newValue) {
          handleSelectOption(newValue);
        } else {
          resetSearchState();
        }
      }}
      renderOption={(props, option) => {
        const { key, onClick: optionOnClick, ...restProps } = props;
        return (
          <Box
            component="li"
            key={option.uuid}
            {...restProps}
            onClick={(event) => {
              optionOnClick?.(event);
              handleSelectOption(option);
            }}
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}
          >
            <Box>
              <Typography variant="body2" fontWeight={500}>
                {option.label}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Customer: {option.customerName ?? 'Unknown'}
              </Typography>
            </Box>
            <Typography
              variant="caption"
              sx={{
                px: 1,
                py: 0.25,
                borderRadius: 4,
                bgcolor: 'action.hover',
                alignSelf: 'center',
                textTransform: 'uppercase',
              }}
            >
              {option.type}
            </Typography>
          </Box>
        );
      }}
      renderInput={(params) => {
        const { color: _inputColor, ...restInputProps } = params.inputProps;

        return (
          <SearchWrapper ref={params.InputProps.ref}>
            <SearchIconWrapper>
              <KeyboardCommandKeyIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            </SearchIconWrapper>
            <StyledInputBase
              inputRef={(node: HTMLInputElement | null) => {
                inputRef.current = node;
                const externalRef = (restInputProps as { ref?: unknown }).ref;
                if (typeof externalRef === 'function') {
                  externalRef(node);
                } else if (externalRef && typeof externalRef === 'object') {
                  (externalRef as { current: HTMLInputElement | null }).current = node;
                }
              }}
              placeholder="Search invoice"
              inputProps={{
                ...restInputProps,
                'aria-label': 'search',
              }}
              endAdornment={
                loading ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', pr: 1.25 }}>
                    <CircularProgress color="inherit" size={16} />
                  </Box>
                ) : (
                  params.InputProps.endAdornment
                )
              }
            />
          </SearchWrapper>
        );
      }}
    />
  );
}