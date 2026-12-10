export function bashQuote(value) {
  return "'" + value.replaceAll("'", "'\\''") + "'";
}
export function bashCommands(origin, code, fileName = 'download') {
  const base = `${origin}/api/files/${code}`;
  return {
    upload: `file='/path/to/your-file.zip'
name="$(basename -- "$file")"
encoded=''
LC_ALL=C
for ((i=0; i<\${#name}; i++)); do
  printf -v hex '%%%02X' "'\${name:i:1}"
  encoded+="$hex"
done
curl --fail --show-error --request PUT ${bashQuote(base)} --header 'Content-Type: application/octet-stream' --header "X-File-Name: $encoded" --data-binary "@$file"`,
    download: `curl --fail --show-error --location ${bashQuote(base + '/download')} --output ${bashQuote('./' + fileName)}`,
  };
}
