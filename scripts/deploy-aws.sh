#!/usr/bin/env bash
set -euo pipefail

[[ $# == 1 && $1 =~ ^https://[a-zA-Z0-9.-]+$ ]] || {
    echo "Usage: $0 WEBSITE_HTTPS_ORIGIN" >&2
    exit 2
}

website=$1
root=$(cd "$(dirname "$0")/.." && pwd)
region=${AWS_REGION:-eu-north-1}
export AWS_PAGER=""

[[ -s $root/out/index.html && -s $root/out/admin/index.html && -s $root/out/inscriere/index.html ]]

stack_output() {
    aws --region "$region" cloudformation describe-stacks --stack-name campionatul5c-archive \
      --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue | [0]" --output text
}

bucket=$(stack_output WebsiteBucket)
distribution=$(stack_output DistributionId)
configured_website=$(stack_output WebsiteUrl)
[[ $bucket != None && $distribution != None && -n $bucket && -n $distribution ]]
[[ $website == "$configured_website" ]] || {
    echo "The website origin differs from the archive stack output." >&2
    exit 1
}

aws --region "$region" s3 sync "$root/out/_next/static" "s3://$bucket/_next/static" \
    --cache-control 'public, max-age=31536000, immutable' --only-show-errors
aws --region "$region" s3 sync "$root/out/" "s3://$bucket/" \
    --exclude '_next/static/*' --exclude 'archive/*' --cache-control 'no-cache' --only-show-errors
invalidation=$(aws --region "$region" cloudfront create-invalidation --distribution-id "$distribution" \
    --paths '/*' --query Invalidation.Id --output text)
echo "Waiting for CloudFront invalidation $invalidation."
aws --region "$region" cloudfront wait invalidation-completed --distribution-id "$distribution" --id "$invalidation"

for path in / /admin/ /inscriere/; do
    curl --fail --silent --show-error --retry 5 --retry-all-errors --max-time 10 "$website$path" --output /dev/null
done
