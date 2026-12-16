// Upstream used the generated OpenAPI client (PrivateService, /private/users/).
// Now the same dev-only operation is a Graft method: PrivateService.createUser,
// hosted only when the backend runs with FASTAPI_ENV=development.
import { GraftConfig, PrivateService } from "graft-api"

GraftConfig.host = process.env.GRAFT_HOST ?? "ws://localhost:9180/ws"
GraftConfig.module = "fastapi-template-api"
GraftConfig.stateless = true

export const createUser = async ({
  email,
  password,
}: {
  email: string
  password: string
}) => {
  const u = await PrivateService.createUser(email, password, "Test User", true)
  // Graft DTO getters -> plain object with the upstream (snake_case) field names
  return {
    id: await u.id,
    email: await u.email,
    full_name: await u.fullName,
    is_active: await u.isActive,
    is_superuser: await u.isSuperuser,
  }
}
