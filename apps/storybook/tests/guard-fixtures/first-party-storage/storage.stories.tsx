import { S3Client } from "@aws-sdk/client-s3"
import { createObjectStore } from "@workspace/storage"

export const Story = { client: new S3Client({}), store: createObjectStore }
