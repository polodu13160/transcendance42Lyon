#!/bin/sh

set -eu

export PGPASSWORD=$(cat /run/secrets/pg_pass)

while true
do
    datestamp=$(date +'%Y-%m-%d')
    timestamp=$(date +'%H-%M')
    dumpfile=/backups/dumpfile_"$datestamp"_"$timestamp"
    
    if pg_dump --format=c > "$dumpfile".tmp && pg_restore --list "$dumpfile".tmp > /dev/null; then
        echo OK
        mv "$dumpfile".tmp "$dumpfile"
        find /backups -name 'dumpfile_*' -mtime +7 -delete
        wget -O - --header "Authorization: Bearer $BEARER_GATUS_TOKEN" --post-data "test" http://gatus:8080/api/v1/endpoints/application_backup/external?success=true
    else
        echo ECHEC
        rm -f "$dumpfile".tmp
    fi
    sleep 21600
done
