# Integration setup

All credentials are server-side only, from `express-api/.env` or optional Azure Key Vault. Restart API/worker after changing environment variables. Integration status indicates presence of configuration, not a successful connection.

| Service | Required environment variables | Current behavior |
|---|---|---|
| Shopify | SHOPIFY_SHOP (store.myshopify.com), SHOPIFY_TOKEN, SHOPIFY_API_VERSION (supported YYYY-MM version) | Admin GraphQL query, first 20 products. Requires read_products scope. |
| Xero | XERO_ACCESS_TOKEN, XERO_TENANT_ID | GET first invoice page. Supply an OAuth access token with required accounting scopes and correct tenant. Token refresh/consent not implemented. |
| Twilio | TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM | Sends real SMS; recipient must be E.164 and permitted by your account. Charges may apply. |
| OpenAI | OPENAI_API_KEY, OPENAI_MODEL | Responses API, up to 500 output tokens. Charges may apply. Do not send sensitive customer data without appropriate permissions and controls. |
| Azure Blob | AZURE_STORAGE_CONNECTION_STRING, AZURE_STORAGE_CONTAINER | Private container; uploads use Azure when configured, otherwise local storage. Retain access to the original account for existing blobs. |
| Azure Key Vault | AZURE_KEY_VAULT_URL | Uses DefaultAzureCredential, e.g. Azure CLI dev identity or managed identity in Azure. Grant secret get access. Secret names are lower-case, hyphen-separated env names (e.g. openai-api-key). Environment values take precedence. |

These operations are examples, not full bidirectional integrations. Shopify/Xero do not persist fetched records or create invoices automatically. Provider-specific OAuth lifecycle, webhook processing, retries, sync and reconciliation must be implemented to match business requirements. Never commit secrets or expose them through public Nuxt runtime config. Blob connection strings should be replaced with managed-identity access for production.

## FontAwesome Pro (optional)

With your own valid Pro entitlement, configure `nuxt-app/.npmrc`:

```ini
@fortawesome:registry=https://npm.fontawesome.com/
//npm.fontawesome.com/:_authToken=${FONTAWESOME_NPM_AUTH_TOKEN}
```

Set the token in your shell/CI secret store, install the appropriate Pro packages and update `plugins/icons.ts` imports. Keep `.npmrc` and tokens private. The delivered app runs with free icons without a Pro token.
