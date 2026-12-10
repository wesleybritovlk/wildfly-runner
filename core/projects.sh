#!/bin/bash

list_projects() {
    echo -e "\n\e[1;34mPROJETOS CONFIGURADOS:\e[0m"
    printf "%-15s | %-12s | %-12s | %-12s | %-20s\n" "NOME" "JAVA" "MAVEN" "WILDFLY" "REPOSITORIO"
    echo "----------------------------------------------------------------------------------------------------------------"
    for p_dir in "$SOURCE_DIR/projects"/*; do
        [ ! -d "$p_dir" ] && continue
        name=$(basename "$p_dir")
        JAVA_VER="N/A"; MVN_PATH="N/A"; WF_SELECTED_VER="N/A"
        source "$p_dir/.engine-versions" 2>/dev/null
        repo_path=$(cat "$p_dir/.repo-path" 2>/dev/null)
        [ -z "$repo_path" ] && continue
        mvn_v=$(echo $MVN_PATH | grep -oP 'maven-\K[0-9.]+' || echo "N/A")
        printf "%-15s | %-12s | %-12s | %-12s | %-20s\n" "$name" "$JAVA_VER" "$mvn_v" "$WF_SELECTED_VER" "$repo_path"
    done
    echo ""
}

update_project() {
    local name=$1
    if [ -z "$name" ]; then
        projects=($(ls -d $SOURCE_DIR/projects/*/ 2>/dev/null | xargs -n1 basename))
        if [ ${#projects[@]} -eq 0 ]; then
            echo "Erro: Nenhum projeto configurado." && exit 1
        fi
        echo "Selecione o projeto para rodar:"
        for i in "${!projects[@]}"; do printf "  %2d) %s\n" "$((i+1))" "${projects[$i]}"; done
        read -p "Escolha (1): " choice
        choice=${choice:-1}
        name=${projects[$((choice-1))]}
    fi
    local p_dir="$SOURCE_DIR/projects/$name"
    [ ! -d "$p_dir" ] && echo "Erro: Projeto nao existe" && exit 1
    echo "--- Atualizando projeto: $name ---"
    install_engines "$name"
    setup_repository "$name" "$p_dir"
    source "$p_dir/.engine-versions"
    REPO_PATH=$(cat "$p_dir/.repo-path")
    configure_profiles "$p_dir" "$REPO_PATH" "$MVN_PATH"
    echo "Projeto $name atualizado com sucesso!"
}

remove_project() {
    local name=$1
    if [ -z "$name" ]; then
        projects=($(ls -d $SOURCE_DIR/projects/*/ 2>/dev/null | xargs -n1 basename))
        if [ ${#projects[@]} -eq 0 ]; then
            echo "Erro: Nenhum projeto configurado." && exit 1
        fi
        echo "Selecione o projeto para rodar:"
        for i in "${!projects[@]}"; do printf "  %2d) %s\n" "$((i+1))" "${projects[$i]}"; done
        read -p "Escolha (1): " choice
        choice=${choice:-1}
        name=${projects[$((choice-1))]}
    fi
    local p_dir="$SOURCE_DIR/projects/$name"
    [ ! -d "$p_dir" ] && echo "Erro: Projeto nao existe" && exit 1
    local repo_path=$(cat "$p_dir/.repo-path")
    read -p "Deseja remover tambem a pasta do codigo fonte em $repo_path? (s/N): " del_repo
    rm -rf "$p_dir"
    if [[ "${del_repo,,}" == "s" ]]; then
        rm -rf "$repo_path"
        echo "Projeto e repositorio removidos."
    else
        echo "Configuracoes removidas. Repositorio mantido em $repo_path"
    fi
}

show_status() {
    local target=$1
    local uid=$(id -u)
    printf "\n\033[1;34mSTATUS DOS SERVICOS EM EXECUCAO (UID: $uid):\033[0m\n"
    printf "%-15s | %-7s | %-7s | %-7s | %-7s | %-10s | %-30s\n" "PROJETO" "PID" "OFFSET" "PORTA" "DEBUG" "MODO" "URL PRINCIPAL"
    echo "----------------------------------------------------------------------------------------------------------------------------"
    while read -r line; do
        [ -z "$line" ] && continue
        pid=$(echo "$pid" | awk '{print $2}')
        pid=$(echo "$line" | awk '{print $2}')
        base_dir=$(echo "$line" | grep -oP '(?<=jboss\.server\.base\.dir=)[^ ]+')
        mode="RUN"
        [[ "$base_dir" == *"/wf-watch-"* ]] && mode="WATCH"
        p_name=$(basename "$base_dir")
        [ -z "$p_name" ] && continue
        [ -n "$target" ] && [ "$target" != "$p_name" ] && continue
        local repo_path=$(cat "$SOURCE_DIR/projects/$p_name/.repo-path" 2>/dev/null)
        local ctx=""
        local target_dir=$(find "$repo_path" -maxdepth 4 -type d -name "WEB-INF" -path "*/target/*" 2>/dev/null | sed 's|/WEB-INF||' | head -n 1)
        if [ -n "$target_dir" ]; then
            ctx=$(basename "$target_dir")
        else
            local war_path=$(find "$repo_path" -name "*.war" -path "*/target/*" -not -path "*/.*" 2>/dev/null | head -n 1)
            ctx=$(basename "$war_path" .war)
        fi
        offset=$(echo "$line" | grep -oP '(?<=port-offset=)[0-9]+' || echo "0")
        port=$((8080 + offset))
        is_debug="False"
        [[ "$line" == *"-agentlib:jdwp"* ]] && is_debug="True"
        if [ -z "$ctx" ] || [ "$ctx" == "ROOT" ]; then 
            url="http://localhost:$port/"
        else 
            url="http://localhost:$port/$ctx"
        fi
        printf "%-15s | %-7s | %-7s | %-7s | %-7s | %-10s | %-30s\n" "$p_name" "$pid" "$offset" "$port" "$is_debug" "$mode" "$url"
        if [ -n "$target" ]; then
            mgmt=$((9990 + offset))
            https=$((8443 + offset))
            debug_port=$(echo "$line" | grep -oP '(?<=address=)[0-9]+' || echo "N/A")
            printf "    └── Detalhes: HTTPS: $https | MGMT: $mgmt | DEBUG: $debug_port | PATH: $base_dir\n"
        fi
    done < <(ps aux | grep "jboss.server.base.dir=/tmp/wf-" | grep -v grep)
    printf "\n"
}

resolve_running() {
    local target=$1 lines=() line
    while read -r line; do
        [ -z "$line" ] && continue
        local n=$(basename "$(echo "$line" | grep -oP '(?<=jboss\.server\.base\.dir=)[^ ]+')")
        [ -n "$target" ] && [ "$target" != "$n" ] && continue
        lines+=("$line")
    done < <(ps aux | grep "jboss.server.base.dir=/tmp/wf-" | grep -v grep)
    if [ ${#lines[@]} -eq 0 ]; then echo "Erro: Projeto nao encontrado ou esse projeto nao esta em execucao${target:+: $target}" >&2; return 1; fi
    if [ -n "$target" ] && [ ${#lines[@]} -eq 1 ]; then c=1; else
    echo "Selecione o projeto em execucao:" >&2
    printf "      %-35s | %-5s | %s\n" "PROJETO EM EXECUCAO" "PORTA" "MODO" >&2
    for i in "${!lines[@]}"; do
        local l=${lines[$i]} bd
        bd=$(echo "$l" | grep -oP '(?<=jboss\.server\.base\.dir=)[^ ]+')
        local off=$(echo "$l" | grep -oP '(?<=port-offset=)[0-9]+' || echo 0)
        local mode="RUN"; [[ "$bd" == *"/wf-watch-"* ]] && mode="WATCH"
        printf "  %2d) %-35s | %-5s | %s\n" "$((i+1))" "$(basename "$bd")" "$((8080 + off))" "$mode" >&2
    done
    read -p "Escolha (numero ou nome) (1): " c </dev/tty; c=${c:-1}
    fi
    line=""
    # aceita numero da lista ou nome (exato; ou parte do nome se so uma instancia casar)
    if [[ "$c" =~ ^[0-9]+$ ]]; then
        [ "$c" -ge 1 ] && [ "$c" -le "${#lines[@]}" ] && line=${lines[$((c-1))]}
    else
        local matches=() exact=()
        for l in "${lines[@]}"; do
            local nm=$(basename "$(echo "$l" | grep -oP '(?<=jboss\.server\.base\.dir=)[^ ]+')")
            [ "$nm" = "$c" ] && exact+=("$l")
            [[ "${nm,,}" == *"${c,,}"* ]] && matches+=("$l")
        done
        if [ ${#exact[@]} -eq 1 ]; then line=${exact[0]}
        elif [ ${#matches[@]} -eq 1 ]; then line=${matches[0]}
        fi
    fi
    if [ -z "$line" ]; then
        echo "Erro: Projeto nao encontrado ou esse projeto nao esta em execucao: $c" >&2
        return 1
    fi
    RUN_LINE=$line
    RUN_NAME=$(basename "$(echo "$line" | grep -oP '(?<=jboss\.server\.base\.dir=)[^ ]+')")
    RUN_OFFSET=$(echo "$line" | grep -oP '(?<=port-offset=)[0-9]+' || echo 0)
    RUN_LOG_DIR=$(echo "$line" | grep -oP '(?<=-Djboss\.server\.log\.dir=)[^ ]+' | tail -n 1)
    RUN_HOME=$(echo "$line" | grep -oP '(?<=-Djboss\.home\.dir=)[^ ]+' | tail -n 1)
}

WF_LOG_AWK='
  /^[0-9][0-9-]+ [0-9:,]+ +(ERROR|FATAL)/ { c="\033[1;31m" }
  /^[0-9][0-9-]+ [0-9:,]+ +WARN/          { c="\033[33m" }
  /^[0-9][0-9-]+ [0-9:,]+ +INFO/          { c="" }
  /^[0-9][0-9-]+ [0-9:,]+ +(DEBUG|TRACE)/ { c="\033[90m" }
  { if (c != "") print c $0 "\033[0m"; else print $0; fflush() }'

live_view() {
    local f=$1 rows saved pid key awk_cmd=awk ret=1
    awk -W version 2>&1 | grep -q mawk && awk_cmd='awk -W interactive'
    rows=$(tput lines 2>/dev/null || echo 24)
    saved=$(stty -g)
    printf '\033[2J\033[%d;1H\033[7m AO VIVO | Ctrl-N: historico/navegar | Ctrl-C: sair \033[0m\033[1;%dr\033[%d;1H' "$rows" "$((rows-1))" "$((rows-1))"
    stty -echo -icanon -isig min 1 time 0
    set -m
    ( tail -n 30 -f "$f" | $awk_cmd "$WF_LOG_AWK" ) &
    pid=$!
    local intr=""
    trap 'intr=1' INT
    while [ -z "$intr" ]; do
        key=""
        IFS= read -rsn1 -t 0.3 key
        [ "$key" = $'\x03' ] && break
        if [ "$key" = $'\x0e' ]; then ret=0; break; fi
    done
    trap - INT
    kill -- -"$pid" 2>/dev/null
    wait "$pid" 2>/dev/null
    set +m
    stty "$saved"
    printf '\033[r\033[2J\033[H'
    return $ret
}

history_view() {
    local f=$1 keys
    local hint='F (voltar ao vivo) | g|G (inicio|fim) | \?|/ (buscar acima|abaixo + Enter) | n|N (proximo|anterior resultado) | q (sair)'
    keys=$(mktemp)
    printf '#command\nm noaction\nM noaction\n\047 noaction\nF quit 2\n' > "$keys"
    less -R -X -i -j.5 --incsearch --lesskey-src="$keys" -Ps"$hint" -PM"$hint" +G "$f"
    local rc=$?
    rm -f "$keys"
    return $rc
}

show_log() {
    resolve_running "$1" || return 1
    local f="$RUN_LOG_DIR/server.log"
    [ -f "$f" ] || { echo "Erro: $f nao existe."; return 1; }
    while live_view "$f"; do history_view "$f"; [ $? -eq 50 ] || break; done
}

open_cli() {
    resolve_running "$1" || return 1
    local cli="$RUN_HOME/bin/jboss-cli.sh" port=$((9990 + RUN_OFFSET))
    [ -x "$cli" ] || { echo "Erro: $cli nao encontrado."; return 1; }
    echo "Conectando em $RUN_NAME (localhost:$port)..."
    "$cli" --connect --controller=localhost:$port
}
