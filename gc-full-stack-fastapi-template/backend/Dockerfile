# Backend image: upstream Python code + Graftcode Gateway (replaces "fastapi run").
FROM python:3.14

ENV PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/backend
ARG GG_VERSION=1.5.2

# Graftcode Gateway (Linux x64 release)
RUN curl -fsSL -o /tmp/gg.tgz "https://github.com/grft-dev/graftcode-gateway/releases/download/v${GG_VERSION}/gg_linux_amd64.tar.gz" \
 && mkdir -p /opt/gg && tar -xzf /tmp/gg.tgz -C /opt/gg && rm /tmp/gg.tgz \
 && GG="$(find /opt/gg -type f -name gg | head -n1)" && chmod +x "$GG" && ln -s "$GG" /usr/local/bin/gg \
 && gg --help > /dev/null

WORKDIR /app/backend
COPY ./backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt && (pip install --no-cache-dir graftcode-context || true)

COPY ./backend/alembic.ini ./backend/graft_api.py ./backend/pyproject.toml /app/backend/
COPY ./backend/scripts /app/backend/scripts
# Windows checkouts (core.autocrlf=true) may contain CRLF; bash needs LF
RUN sed -i 's/\r$//' /app/backend/scripts/*.sh
COPY ./backend/app /app/backend/app

EXPOSE 9180
CMD ["bash", "-c", "bash scripts/prestart.sh && bash scripts/run-gg-backend.sh"]
