import type { MouseEvent } from 'react';
import { IconButton, InputAdornment } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

export interface SelectClearIconProps {
    onClear: () => void;
    visible?: boolean;
    ariaLabel?: string;
    disabled?: boolean;
}

export function SelectClearIcon({
    onClear,
    visible = true,
    ariaLabel = 'Clear selection',
    disabled = false,
}: SelectClearIconProps) {
    if (!visible) return null;

    const handleMouseDown = (e: MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        e.preventDefault();
    };

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        onClear();
    };

    return (
        <InputAdornment
            position="end"
            sx={{
                position: 'absolute',
                right: 24,
                pointerEvents: 'auto',
            }}
        >
            <IconButton
                className="clear-select-btn"
                size="small"
                aria-label={ariaLabel}
                disabled={disabled}
                onMouseDown={handleMouseDown}
                onClick={handleClick}
                sx={{
                    opacity: 0,
                    transition: 'opacity 150ms ease',
                    p: 0.25,
                }}
            >
                <CloseIcon fontSize="small" />
            </IconButton>
        </InputAdornment>
    );
}