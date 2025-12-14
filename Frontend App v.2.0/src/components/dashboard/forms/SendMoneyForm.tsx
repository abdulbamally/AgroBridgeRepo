// src/components/dashboard/forms/SendMoneyForm.tsx
import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { useAuth } from '../../../context/AuthContext';
import { Loader2 } from 'lucide-react';
import { Separator } from '../../ui/separator';

interface SendMoneyFormProps {
    walletBalance: number;
    onTransferSuccess: () => void;
}

const SendMoneyForm: React.FC<SendMoneyFormProps> = ({ walletBalance, onTransferSuccess }) => {
    const { user, token } = useAuth();
    const [recipientId, setRecipientId] = useState('');
    const [amount, setAmount] = useState<number>(0);
    const [isVerifying, setIsVerifying] = useState(false);
    const [isTransferring, setIsTransferring] = useState(false);
    const [isRecipientValid, setIsRecipientValid] = useState(false);
    const [recipientInfo, setRecipientInfo] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Effect to handle wallet ID verification
    useEffect(() => {
        const verifyRecipient = async () => {
            if (!recipientId || recipientId.length < 5) {
                setIsRecipientValid(false);
                setRecipientInfo(null);
                return;
            }

            setIsVerifying(true);
            setError(null);

            try {
                // TODO: Replace with your actual backend API endpoint
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/wallet/verify/${recipientId}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                });

                const data = await response.json();

                if (!response.ok) {
                    setIsRecipientValid(false);
                    setRecipientInfo(null);
                    setError(data.message || 'Recipient not found');
                } else {
                    setIsRecipientValid(true);
                    setRecipientInfo(data.user.fullName);
                }
            } catch (err) {
                setIsRecipientValid(false);
                setRecipientInfo(null);
                setError('Failed to verify wallet ID.');
            } finally {
                setIsVerifying(false);
            }
        };

        const debounceTimeout = setTimeout(verifyRecipient, 500);
        return () => clearTimeout(debounceTimeout);
    }, [recipientId, user]);

    const handleTransfer = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsTransferring(true);
        setError(null);

        try {
            // TODO: Replace with your actual backend API endpoint
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/wallet/transfer`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                    recipientId,
                    amount: parseFloat(amount.toFixed(2)),
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Transfer failed.');
            }

            onTransferSuccess();

        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsTransferring(false);
        }
    };

    const isButtonDisabled = isTransferring || !isRecipientValid || amount <= 0 || amount > walletBalance;

    return (
        <form onSubmit={handleTransfer} className="space-y-4 py-4">
            <div>
                <Label htmlFor="recipientId">Recipient Wallet ID</Label>
                <Input
                    id="recipientId"
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    placeholder="Enter recipient wallet ID"
                    required
                />
                {isVerifying && <p className="text-sm text-muted-foreground mt-2">Verifying...</p>}
                {!isVerifying && recipientInfo && (
                    <p className="text-sm text-green-600 mt-2">Recipient: {recipientInfo}</p>
                )}
                {!isVerifying && !isRecipientValid && recipientId.length > 0 && (
                     <p className="text-sm text-destructive mt-2">Invalid or unverified wallet ID.</p>
                )}
            </div>

            <div>
                <Label htmlFor="amount">Amount</Label>
                <Input
                    id="amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value))}
                    min="0"
                    placeholder="Enter amount"
                    required
                />
                 {amount > walletBalance && (
                     <p className="text-sm text-destructive mt-2">Amount exceeds your wallet balance.</p>
                 )}
            </div>

            <Separator />
            
            <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-muted-foreground">Current Balance:</span>
                <span>₦{walletBalance.toLocaleString()}</span>
            </div>

            {error && <p className="text-destructive text-sm mt-4">{error}</p>}

            <Button
                type="submit"
                className="w-full mt-4"
                disabled={isButtonDisabled}
            >
                {isTransferring && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isTransferring ? "Transferring..." : "Transfer"}
            </Button>
        </form>
    );
};

export default SendMoneyForm;