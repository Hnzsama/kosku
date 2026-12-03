import type { ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export default function AppLogoIcon({
    className,
    alt = 'Logo KosKu',
    ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
    return (
        <img
            src="/favicon-96x96.png"
            alt={alt}
            className={cn('rounded-md object-contain', className)}
            {...props}
        />
    );
}
