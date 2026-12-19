import { useEffect, useRef, useState } from 'react';
import {
  Autocomplete,
  Box,
  CircularProgress,
  InputBase,
  Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import KeyboardCommandKeyIcon from '@mui/icons-material/KeyboardCommandKey';

export interface SearchOption {
  uuid: string;
  type: string;
  label: string;
  meta?: string;
}

const DEBOUNCE_MS = 350;
const MOCK_DELAY_MS = 3000;

const DUMMY_DATA: SearchOption[] = [
  { uuid: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', type: 'plot', label: 'Plot A-101', meta: 'Block A' },
  { uuid: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed', type: 'customer', label: 'Ali Raza', meta: 'Active Buyer' },
  { uuid: '6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b', type: 'invoice', label: 'TOK-14', meta: 'PKR 10,000' },
  { uuid: 'c776961e-6c9c-4c36-9f6d-5d6f49e7b111', type: 'plot', label: 'Plot C-204', meta: 'Corner' },
];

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

async function fetchSearchOptions(query: string, signal: AbortSignal): Promise<SearchOption[]> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, MOCK_DELAY_MS);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });

  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return DUMMY_DATA.filter(
    (item) =>
      item.label.toLowerCase().includes(normalized) ||
      item.type.toLowerCase().includes(normalized) ||
      item.uuid.toLowerCase().includes(normalized),
  );
}

export function GlobalSearch() {
  const [inputValue, setInputValue] = useState('');
  const [selectedValue, setSelectedValue] = useState<SearchOption | null>(null);
  const [options, setOptions] = useState<SearchOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const activeControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const trimmed = inputValue.trim();

    if (!trimmed) {
      activeControllerRef.current?.abort();
      activeControllerRef.current = null;
      setOptions([]);
      setLoading(false);
      setOpen(false);
      return;
    }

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
          setOpen(results.length > 0);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (currentRequestId !== requestIdRef.current) return;
          setOptions([]);
          setOpen(false);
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
        if (options.length > 0) setOpen(true);
      }}
      onClose={() => setOpen(false)}
      value={selectedValue}
      inputValue={inputValue}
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
          setOpen(false);
        }
      }}
      onChange={(_event, newValue) => {
        setSelectedValue(newValue);
        if (newValue) {
          alert(
            `Selected:\nLabel: ${newValue.label}\nType: ${newValue.type}\nUUID: ${newValue.uuid}`,
          );
        }
      }}
      renderOption={(props, option) => {
        const { key, ...restProps } = props;
        return (
          <Box
            component="li"
            key={option.uuid}
            {...restProps}
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}
          >
            <Box>
              <Typography variant="body2" fontWeight={500}>
                {option.label}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {option.uuid}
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
      renderInput={(params) => (
        <SearchWrapper ref={params.InputProps.ref}>
          <SearchIconWrapper>
            <KeyboardCommandKeyIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </SearchIconWrapper>
          <StyledInputBase
            {...params.inputProps}
            placeholder="Search invoice"
            inputProps={{
              ...params.inputProps,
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
      )}
    />
  );
}