#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mvn "$@" -DskipTests package org.apache.maven.plugins:maven-dependency-plugin:3.11.0:build-classpath -DincludeScope=runtime -Dmdep.outputFile=target/runtime-classpath
