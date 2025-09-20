"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Shield, Link, ExternalLink, Loader2, CheckCircle, AlertCircle } from "lucide-react"
import { blockchainManager } from "@/lib/blockchain"

interface BlockchainStatusProps {
  claimId?: string
  onVerificationComplete?: (verification: any) => void
}

export function BlockchainStatus({ claimId, onVerificationComplete }: BlockchainStatusProps) {
  const [isConnected, setIsConnected] = useState(false)
  const [account, setAccount] = useState<string | null>(null)
  const [networkStatus, setNetworkStatus] = useState<any>(null)
  const [verification, setVerification] = useState<any>(null)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)

  useEffect(() => {
    loadNetworkStatus()
    if (claimId) {
      loadClaimVerification()
    }
  }, [claimId])

  const loadNetworkStatus = async () => {
    const result = await blockchainManager.getNetworkStatus()
    if (result.success) {
      setNetworkStatus(result.status)
      setIsConnected(result.status.connected)
      setAccount(result.status.account)
    }
  }

  const loadClaimVerification = async () => {
    if (!claimId) return

    const result = await blockchainManager.getClaimVerification(claimId)
    if (result.success) {
      setVerification(result.verification)
    }
  }

  const handleConnectWallet = async () => {
    setIsConnecting(true)
    const result = await blockchainManager.connectWallet()

    if (result.success) {
      setIsConnected(true)
      setAccount(result.account)
      await loadNetworkStatus()
    }

    setIsConnecting(false)
  }

  const handleVerifyClaim = async () => {
    if (!claimId) return

    setIsVerifying(true)
    const result = await blockchainManager.verifyClaim(claimId, {})

    if (result.success) {
      setVerification(result.verification)
      onVerificationComplete?.(result.verification)
    }

    setIsVerifying(false)
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Shield className="h-5 w-5 text-primary" />
          Blockchain Verification
          {verification?.verified && (
            <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">Verified</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Network Status */}
        {networkStatus && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Network:</span>
              <span className="font-medium">{networkStatus.network}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Block:</span>
              <span className="font-mono text-xs">{networkStatus.blockNumber?.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Gas Price:</span>
              <span className="font-mono text-xs">{networkStatus.gasPrice} Gwei</span>
            </div>
          </div>
        )}

        {/* Wallet Connection */}
        {!isConnected ? (
          <Button
            onClick={handleConnectWallet}
            disabled={isConnecting}
            className="w-full bg-primary hover:bg-primary/90"
          >
            {isConnecting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <Link className="mr-2 h-4 w-4" />
                Connect Wallet
              </>
            )}
          </Button>
        ) : (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Wallet Connected:</strong> {formatAddress(account || "")}
            </AlertDescription>
          </Alert>
        )}

        {/* Claim Verification */}
        {claimId && (
          <div className="space-y-3">
            {verification ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {verification.verified ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                  )}
                  <span className="text-sm font-medium">
                    {verification.verified ? "Claim Verified" : "Verification Pending"}
                  </span>
                </div>

                {verification.txHash && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Transaction:</span>
                      <a
                        href={`https://mumbai.polygonscan.com/tx/${verification.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-primary hover:underline font-mono"
                      >
                        {formatAddress(verification.txHash)}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Block:</span>
                      <span className="font-mono">{verification.blockNumber?.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Confirmations:</span>
                      <span className="font-mono">{verification.confirmations}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Button
                onClick={handleVerifyClaim}
                disabled={!isConnected || isVerifying}
                variant="outline"
                className="w-full bg-transparent"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying on Blockchain...
                  </>
                ) : (
                  <>
                    <Shield className="mr-2 h-4 w-4" />
                    Verify Claim
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {/* Info */}
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription className="text-xs">
            Blockchain verification provides immutable proof of claim authenticity using Polygon network. All
            verifications are permanently recorded and publicly auditable.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}
