// Hook for tracking user product behavior automatically
import { useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/lib/api';

interface UseProductBehaviorOptions {
    productId?: string;
    enabled?: boolean;
}

export function useProductBehavior({ productId, enabled = true }: UseProductBehaviorOptions) {
    const { token } = useAuth();
    const viewStartTime = useRef<number>(Date.now());
    const hasTrackedView = useRef(false);

    // Track product view when component mounts
    useEffect(() => {
        if (!enabled || !token || !productId || hasTrackedView.current) return;

        hasTrackedView.current = true;
        viewStartTime.current = Date.now();

        // Track initial view
        apiService.trackProductView(productId, undefined, token).catch(console.error);

        // Track view duration when component unmounts
        return () => {
            if (token && productId) {
                const durationMs = Date.now() - viewStartTime.current;
                if (durationMs > 1000) { // Only track if viewed for more than 1 second
                    apiService.trackProductView(productId, durationMs, token).catch(console.error);
                }
            }
        };
    }, [productId, token, enabled]);

    const trackClick = (action: string) => {
        if (!token || !productId) return;
        apiService.trackProductClick(productId, action, token).catch(console.error);
    };

    return { trackClick };
}

