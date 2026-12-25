export const displayAmount = (currency: string, amount: number|string): string => {
    const value = Number(amount);
    if (!value) return '';

    const digits = currency === 'PKR' ? 0 : 2;

    const formattedAmount = value.toLocaleString('en', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    });

    return `${currency || ''} ${formattedAmount}`.trim();
};

export const displayPhone = (phoneCode: string, phoneNumber: string): string => {
    return `(${phoneCode}) ${phoneNumber}`;
};