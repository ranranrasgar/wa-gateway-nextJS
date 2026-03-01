export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const formatPhone = (phone: string) => {
    let formatted = phone.replace(/\D/g, '');
    if (formatted.startsWith('0')) {
        formatted = '62' + formatted.slice(1);
    }
    return formatted;
};
